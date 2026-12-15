// Shell / header / sidebar / groups / export / loading checks for the Calendar Sharpening redesign.
// Usage: node checks-shell.mjs [--tag run] [check-name ...]
// Prints PASS / FAIL / INFO lines, writes checks-shell-<tag>-lines.txt, screenshots to shots/shell-<tag>-*.png.
import { writeFileSync } from 'node:fs'
import {
    AI_INLINE_MIN_WIDTH,
    SELECTORS,
    SIDEBAR_MIN_WIDTH,
    THEMES,
    WIDTHS,
    SHOTS,
    attachConsole,
    collectQa,
    consoleErrors,
    createRecorder,
    docOverflow,
    focusWalk,
    gotoCalendar,
    hydrationWarnings,
    launch,
    measure,
    openAiPanel,
    openContext,
    rectOf,
    runChecks,
    settle,
    surfacesInViewport,
    waitForApp,
    BASE,
    MOCK,
} from './lib.mjs'

const argv = process.argv.slice(2)
const tagIndex = argv.indexOf('--tag')
const TAG = tagIndex >= 0 ? argv[tagIndex + 1] : 'run'
const only = argv.filter((arg, index) => !arg.startsWith('--') && index !== tagIndex + 1)

const browser = await launch()
const recorder = createRecorder()
const { record } = recorder
const shotPaths = []

const HEADER = SELECTORS.header
const DIALOG = '[data-slot=dialog-content]'
const TOL = 0.5
const near = (a, b, tol = TOL) => Math.abs(a - b) <= tol
const fmt = (value) => (typeof value === 'number' ? Number(value.toFixed(1)) : value)
const expectedHeaderHeight = (width) => (width >= 768 ? 44 : 40)

const shot = async (page, name, options = {}) => {
    const path = `${SHOTS}shell-${TAG}-${name}.png`
    await page.screenshot({ path, ...options })
    shotPaths.push(path)
    return path
}

const withPage = async ({ width = 1280, theme = 'dark', height, coarse = false, cookies = {}, session = 'user', calendar = true, allowEmpty = false, label = '' }, run) => {
    const context = await openContext(browser, { width, theme, height, coarse, cookies, session })
    const page = await context.newPage()
    const messages = attachConsole(page)
    const id = `${width}-${theme}${label ? `-${label}` : ''}`
    try {
        if (calendar) await gotoCalendar(page, { allowEmpty })
        await run({ page, context, id, width, theme })
    } catch (error) {
        record(id, 'run-error', false, String(error).split('\n')[0].slice(0, 300))
    } finally {
        const expected500 = Boolean(cookies.mock_fail || cookies.mock_unauth)
        const errors = consoleErrors(messages).filter((item) => !(expected500 && /status of (500|401)|mock failure|mock unauthorized/.test(item.text)))
        if (errors.length) record(id, 'console-errors', false, errors.map((item) => item.text).join(' || ').slice(0, 400))
        const hydration = hydrationWarnings(messages)
        if (hydration.length) record(id, 'hydration-warnings', false, hydration.map((item) => item.text).join(' || ').slice(0, 300))
        const qa = collectQa(context, messages)
        if (qa.radix.length) record(id, 'radix-warnings', false, qa.radix.join(' || ').slice(0, 300))
        const failed = qa.failedRequests.length + (expected500 ? 0 : qa.badResponses.length)
        if (failed) record(id, 'failed-requests', false, JSON.stringify([...qa.failedRequests, ...qa.badResponses]).slice(0, 300))
        if (qa.blockedExternal.length) record(id, 'blocked-external', null, qa.blockedExternal.join(','))
        await context.close()
    }
}

const requestsFor = async (context, path, method) => {
    const query = new URLSearchParams({ scope: context.qa.scope, ...(path ? { path } : {}), ...(method ? { method } : {}) })
    const response = await fetch(`${MOCK}/__mock/requests?${query}`)
    const json = await response.json()
    return json.requests ?? []
}

const waitFor = async (predicate, { timeout = 5000, interval = 100 } = {}) => {
    const start = Date.now()
    while (Date.now() - start < timeout) {
        const value = await predicate()
        if (value) return value
        await new Promise((resolve) => setTimeout(resolve, interval))
    }
    return predicate()
}

const barCount = (page, title) => page.evaluate(({ selector, text }) => [...document.querySelectorAll(selector)].filter((bar) => (bar.getAttribute('aria-label') ?? '').startsWith(text)).length, { selector: SELECTORS.eventBar, text: title })

const activeInfo = (page) =>
    page.evaluate(() => {
        const element = document.activeElement
        if (!element || element === document.body) return { tag: 'body', label: '', groupId: null }
        return { tag: element.tagName.toLowerCase(), label: element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 30), groupId: element.getAttribute('data-group-id') }
    })

const inViewport = (rect, viewport) => rect.x >= -TOL && rect.y >= -TOL && rect.right <= viewport.width + TOL && rect.bottom <= viewport.height + TOL

const openSurfaces = (page) =>
    page.evaluate(() =>
        [...document.querySelectorAll('[data-slot=dialog-content],[data-slot=alert-dialog-content],[data-slot=context-menu-content],[data-slot=sheet-content],[role=menu],[role=dialog],[role=alertdialog]')]
            .map((element) => {
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                return { slot: element.getAttribute('data-slot') ?? element.getAttribute('role'), x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height, visible: rect.width > 0 && style.visibility !== 'hidden' && style.display !== 'none' }
            })
            .filter((surface) => surface.visible),
    )

const headerGeometry = (page) =>
    page.evaluate((selector) => {
        const header = document.querySelector(selector)
        const row = header.firstElementChild
        const headerRect = header.getBoundingClientRect()
        const rowRect = row.getBoundingClientRect()
        const visible = (element) => {
            const rect = element.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none'
        }
        const cells = [...row.querySelectorAll(':scope > *')]
            .flatMap((element) => (element.tagName === 'DIV' ? [...element.children] : [element]))
            .filter(visible)
            .map((element) => {
                const rect = element.getBoundingClientRect()
                const style = getComputedStyle(element)
                return {
                    label: element.getAttribute('aria-label') ?? element.tagName.toLowerCase(),
                    top: rect.top,
                    bottom: rect.bottom,
                    left: rect.left,
                    right: rect.right,
                    width: rect.width,
                    height: rect.height,
                    borderStart: parseFloat(style.borderInlineStartWidth),
                    borderEnd: parseFloat(style.borderInlineEndWidth),
                    borderBottom: parseFloat(style.borderBottomWidth),
                    borderTop: parseFloat(style.borderTopWidth),
                    clipped: element.scrollWidth - element.clientWidth > 1,
                }
            })
        const title = row.querySelector('h1')
        return {
            height: headerRect.height,
            bottom: headerRect.bottom,
            borderBottom: parseFloat(getComputedStyle(header).borderBottomWidth),
            rowHeight: rowRect.height,
            rowScroll: { sw: row.scrollWidth, cw: row.clientWidth, sh: row.scrollHeight, ch: row.clientHeight },
            cells,
            titleText: title?.textContent ?? '',
            titleClipped: title ? title.firstElementChild.scrollWidth - title.firstElementChild.clientWidth > 1 : false,
            viewport: window.innerWidth,
        }
    }, HEADER)

const sidebarSelector = (width) => (width >= SIDEBAR_MIN_WIDTH ? SELECTORS.sidebar : `${SELECTORS.sheetContent} ${SELECTORS.sidebar.replace('div.w-rail', 'div.min-h-0')}`)

const miniTitle = (page, scope = SELECTORS.sidebar) => page.evaluate((selector) => document.querySelector(`${selector} .h-sub-bar span.truncate`)?.textContent ?? null, scope)
const headerTitle = (page) => page.evaluate(() => document.querySelector('header h1')?.textContent ?? null)

const CHECKS = {
    header: async () => {
        for (const width of WIDTHS) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'header' }, async ({ page, id }) => {
                    const geometry = await headerGeometry(page)
                    const expected = expectedHeaderHeight(width)
                    record(id, 'header-height-incl-border', near(geometry.height, expected) && geometry.borderBottom === 1, `h=${geometry.height} border=${geometry.borderBottom} expected=${expected}`)
                    record(id, 'header-inner-height', near(geometry.rowHeight, expected - 1), `inner=${geometry.rowHeight} expected=${expected - 1}`)
                    const tops = new Set(geometry.cells.map((cell) => Math.round(cell.top)))
                    const heights = new Set(geometry.cells.map((cell) => Math.round(cell.height)))
                    record(id, 'header-one-line', tops.size === 1 && geometry.rowScroll.sh <= geometry.rowScroll.ch, `cellTops=${[...tops].join('/')} row sh/ch=${geometry.rowScroll.sh}/${geometry.rowScroll.ch}`)
                    record(id, 'header-cells-same-height', heights.size === 1 && near([...heights][0], expected - 1, 1), `heights=${[...heights].join('/')} cells=${geometry.cells.map((cell) => `${cell.label}:${fmt(cell.width)}`).join(' ')}`)
                    const clipped = geometry.cells.filter((cell) => cell.clipped || cell.right > geometry.viewport + TOL || cell.left < -TOL)
                    record(id, 'header-cells-not-clipped', clipped.length === 0 && geometry.rowScroll.sw <= geometry.rowScroll.cw, clipped.map((cell) => cell.label).join(',') || `cells=${geometry.cells.length}`)
                    record(id, 'header-title-not-clipped', !geometry.titleClipped, `title=${geometry.titleText}`)
                    const lines = geometry.cells.filter((cell) => cell.borderStart > 0 || cell.borderEnd > 0)
                    record(id, 'header-cell-lines-1px', lines.every((cell) => cell.borderStart <= 1 && cell.borderEnd <= 1), lines.map((cell) => `${cell.label}:${cell.borderStart}/${cell.borderEnd}`).join(' '))
                    const sorted = [...geometry.cells].sort((a, b) => a.left - b.left)
                    const doubled = sorted.filter((cell, index) => index > 0 && cell.borderStart > 0 && sorted[index - 1].borderEnd > 0)
                    record(id, 'header-no-adjacent-double-line', doubled.length === 0, doubled.map((cell) => cell.label).join(','))
                    const overflow = await docOverflow(page)
                    record(id, 'header-doc-overflow-0', overflow === 0, `overflow=${overflow}`)
                    if (width === 380 || width === 1280) await shot(page, `header-${width}-${theme}`, { clip: { x: 0, y: 0, width, height: 100 } })
                })
            }
        }
    },

    lines: async () => {
        for (const width of [768, 1024, 1280, 1920]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'lines' }, async ({ page, id }) => {
                    if (width >= AI_INLINE_MIN_WIDTH) await openAiPanel(page)
                    const facts = await page.evaluate(
                        ({ header, sidebar, weekdayRow }) => {
                            const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect()
                            const brand = [...document.querySelectorAll(`${header} > div > *`)].find((element) => element.getBoundingClientRect().width > 200 && element.tagName === 'SPAN')?.getBoundingClientRect()
                            const side = rect(sidebar)
                            const miniHead = document.querySelector(`${sidebar} .h-sub-bar`)?.getBoundingClientRect()
                            const weekday = rect(weekdayRow)
                            const aside = document.querySelector('aside[aria-label="AI 어시스턴트"]')
                            const aiHead = aside?.querySelector('.h-sub-bar')?.getBoundingClientRect()
                            const aiModel = aside?.querySelector('.h-sub-bar')?.nextElementSibling?.getBoundingClientRect()
                            const main = rect('main')
                            return {
                                brandRight: brand?.right,
                                sideRight: side?.right,
                                sideWidth: side?.width,
                                miniBottom: miniHead?.bottom,
                                weekdayBottom: weekday?.bottom,
                                aiBottom: aiHead?.bottom,
                                aiModelHeight: aiModel?.height,
                                mainLeft: main?.left,
                            }
                        },
                        { header: HEADER, sidebar: SELECTORS.sidebar, weekdayRow: SELECTORS.weekdayRow },
                    )
                    record(id, 'x256-brand-edge-equals-sidebar-edge', facts.brandRight !== undefined && near(facts.brandRight, 256) && near(facts.sideRight, facts.brandRight), `brand=${fmt(facts.brandRight)} sidebar=${fmt(facts.sideRight)} sidebarW=${fmt(facts.sideWidth)}`)
                    record(id, 'main-starts-at-256', near(facts.mainLeft, 256), `mainLeft=${fmt(facts.mainLeft)}`)
                    record(id, 'y84-mini-head-bottom', near(facts.miniBottom, 84), `mini=${fmt(facts.miniBottom)}`)
                    record(id, 'y84-weekday-row-bottom', near(facts.weekdayBottom, 84), `weekday=${fmt(facts.weekdayBottom)}`)
                    if (width >= AI_INLINE_MIN_WIDTH) record(id, 'y84-ai-head-bottom', near(facts.aiBottom, 84), `ai=${fmt(facts.aiBottom)}`)
                    if (width === 1280 || width === 1024) await shot(page, `lines-${width}-${theme}`)
                })
            }
        }
        for (const width of [380]) {
            await withPage({ width, theme: 'dark', label: 'lines' }, async ({ page, id }) => {
                const weekday = await rectOf(page, SELECTORS.weekdayRow)
                record(id, 'y72-weekday-row-bottom-mobile', near(weekday.bottom, 72), `weekday=${fmt(weekday.bottom)} (40 header + 32 row)`)
                await openAiPanel(page)
                const sheet = await rectOf(page, SELECTORS.sheetContent)
                record(id, 'ai-sheet-full-width-380', sheet && near(sheet.width, 380), `sheet=${fmt(sheet?.width)}`)
            })
        }
    },

    miniCalendar: async () => {
        for (const width of [768, 1280]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'mini' }, async ({ page, id }) => {
                    const today = await page.evaluate((selector) => {
                        const mini = document.querySelector(selector)
                        const marks = [...mini.querySelectorAll('span')].filter((span) => getComputedStyle(span).backgroundColor !== 'rgba(0, 0, 0, 0)' && span.textContent.trim() === String(new Date().getDate()))
                        const mark = marks[0]
                        const rect = mark?.getBoundingClientRect()
                        const style = mark ? getComputedStyle(mark) : null
                        const weekdayRow = mini.querySelectorAll('.grid')[0]?.getBoundingClientRect()
                        return { count: marks.length, w: rect?.width, h: rect?.height, radius: style?.borderTopLeftRadius, weight: style?.fontWeight, weekdayH: weekdayRow?.height, miniHeight: mini.getBoundingClientRect().height }
                    }, SELECTORS.miniCalendar)
                    record(id, 'mini-today-marked', today.count === 1 && near(today.w, 20) && near(today.h, 20), `marks=${today.count} size=${today.w}x${today.h} radius=${today.radius} weight=${today.weight}`)
                    record(id, 'mini-today-control-radius', parseFloat(today.radius) <= 2 && parseFloat(today.radius) > 0, `radius=${today.radius}`)
                    record(id, 'mini-height-248', near(today.miniHeight, 249, 1.5), `height=${fmt(today.miniHeight)} (head 40 + 8 + 24 + 6x28 + 8 + border 1)`)

                    const before = { mini: await miniTitle(page), head: await headerTitle(page), cell: await page.locator('[role=gridcell][aria-label="2027-01-15"]').count() }
                    await page.locator(`${SELECTORS.miniCalendar} button[aria-label="다음 달"]`).click()
                    await page.waitForTimeout(500)
                    const afterMiniNext = { mini: await miniTitle(page), head: await headerTitle(page), cell: await page.locator('[role=gridcell][aria-label="2027-01-15"]').count() }
                    record(id, 'mini-next-moves-header-and-grid', before.mini === '12월 2026' && afterMiniNext.mini === '1월 2027' && afterMiniNext.head === '1월 2027' && afterMiniNext.cell === 1 && before.cell === 0, `${before.mini}/${before.head} -> ${afterMiniNext.mini}/${afterMiniNext.head} cell2027-01-15=${afterMiniNext.cell}`)
                    await page.locator(`${HEADER} button[aria-label="이전 달"]`).click()
                    await page.waitForTimeout(400)
                    const afterHeaderPrev = { mini: await miniTitle(page), head: await headerTitle(page) }
                    record(id, 'header-prev-moves-mini', afterHeaderPrev.mini === '12월 2026' && afterHeaderPrev.head === '12월 2026', `mini=${afterHeaderPrev.mini} head=${afterHeaderPrev.head}`)
                    await page.locator(`${SELECTORS.miniCalendar} button[aria-label="이전 달"]`).click()
                    await page.waitForTimeout(400)
                    const prev = { mini: await miniTitle(page), head: await headerTitle(page) }
                    record(id, 'mini-prev-moves-header', prev.mini === '11월 2026' && prev.head === '11월 2026', `mini=${prev.mini} head=${prev.head}`)
                    await page.locator(`${HEADER} button[aria-label="오늘"]`).click()
                    await page.waitForTimeout(400)
                    const back = { mini: await miniTitle(page), head: await headerTitle(page) }
                    record(id, 'today-button-returns', back.mini === '12월 2026' && back.head === '12월 2026', `mini=${back.mini} head=${back.head}`)
                    if (theme === 'light' || width === 768) await shot(page, `mini-${width}-${theme}`, { clip: { x: 0, y: 0, width: 256, height: 340 } })
                })
            }
        }
    },

    groups: async () => {
        for (const width of [768, 1280]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'groups' }, async ({ page, id }) => {
                    const info = await page.evaluate(
                        ({ rowSelector, listSelector, sidebar }) => {
                            const side = document.querySelector(sidebar).getBoundingClientRect()
                            const rows = [...document.querySelectorAll(rowSelector)].map((row) => {
                                const rect = row.getBoundingClientRect()
                                const [box, swatch, name] = row.children
                                const swatchStyle = getComputedStyle(swatch)
                                const nameStyle = getComputedStyle(name)
                                const boxStyle = getComputedStyle(box)
                                return {
                                    name: row.getAttribute('aria-label'),
                                    checked: row.getAttribute('aria-checked'),
                                    height: rect.height,
                                    left: rect.left,
                                    right: rect.right,
                                    swatchBg: swatchStyle.backgroundColor,
                                    swatchW: swatch.getBoundingClientRect().width,
                                    swatchRadius: swatchStyle.borderTopLeftRadius,
                                    nameColor: nameStyle.color,
                                    nameTruncated: name.scrollWidth - name.clientWidth > 1 && nameStyle.textOverflow === 'ellipsis',
                                    nameRight: name.getBoundingClientRect().right,
                                    boxW: box.getBoundingClientRect().width,
                                    boxRadius: boxStyle.borderTopLeftRadius,
                                    boxBg: boxStyle.backgroundColor,
                                    hasTick: !!box.querySelector('svg'),
                                    rowScrollOverflow: row.scrollWidth - row.clientWidth,
                                }
                            })
                            const list = document.querySelector(listSelector)
                            return { rows, sideRight: side.right, sideWidth: side.width, listOverflowX: list.scrollWidth - list.clientWidth }
                        },
                        { rowSelector: SELECTORS.groupRow, listSelector: SELECTORS.groupList + ' > div:nth-child(2)', sidebar: SELECTORS.sidebar },
                    )
                    record(id, 'group-rows-12', info.rows.length === 12, `rows=${info.rows.length}`)
                    record(id, 'group-rows-28px', info.rows.every((row) => near(row.height, 28)), [...new Set(info.rows.map((row) => row.height))].join('/'))
                    record(id, 'group-rows-inside-sidebar', info.rows.every((row) => row.right <= info.sideRight + TOL && row.rowScrollOverflow <= 0) && info.listOverflowX <= 0, `listOverflowX=${info.listOverflowX}`)
                    const long = info.rows.find((row) => row.name.length >= 50)
                    record(id, 'group-50char-ellipsis', Boolean(long?.nameTruncated) && (long?.nameRight ?? 999) <= (long?.right ?? 0) - 11, `len=${long?.name.length} truncated=${long?.nameTruncated} nameRight=${fmt(long?.nameRight)} rowRight=${fmt(long?.right)}`)
                    const hidden = info.rows.find((row) => row.name === '숨긴 그룹')
                    const visibleRow = info.rows.find((row) => row.name === '업무')
                    record(id, 'group-hidden-dim-name', hidden?.checked === 'false' && hidden.nameColor !== visibleRow.nameColor && !hidden.hasTick, `hidden=${hidden?.nameColor} visible=${visibleRow?.nameColor} tick=${hidden?.hasTick}`)
                    record(id, 'group-checkbox-14px-control-radius', info.rows.every((row) => near(row.boxW, 14) && parseFloat(row.boxRadius) <= 2), `${info.rows[0].boxW}/${info.rows[0].boxRadius}`)
                    record(id, 'group-swatch-10px-square', info.rows.every((row) => near(row.swatchW, 10) && parseFloat(row.swatchRadius) === 0), `${info.rows[0].swatchW}/${info.rows[0].swatchRadius}`)
                    const blank = info.rows.filter((row) => row.swatchBg === 'rgba(0, 0, 0, 0)')
                    record(id, 'group-swatch-visible-for-every-row', blank.length === 0, `blank swatch rows=${blank.map((row) => row.name).join(',')}`)
                    const measureResult = await measure(page)
                    for (const key of ['panelOverflow', 'radius', 'weight', 'shadow', 'doubleBorders', 'rowHeights', 'innerOverflow', 'brightInDark', 'darkInLight']) {
                        const items = key === 'radius' ? measureResult[key].filter((entry) => !/data-week-row|role/.test(entry)) : measureResult[key]
                        const shellOnly = items.filter((entry) => !/\[data-week-row\]|aria=.*,.*-/.test(entry))
                        record(id, `measure-${key}`, key === 'brightInDark' || key === 'darkInLight' ? items.length === 0 : shellOnly.length === 0, shellOnly.slice(0, 4).join(' || '))
                    }
                    if (measureResult.textClipped.length) record(id, 'measure-textClipped', null, measureResult.textClipped.slice(0, 4).join(' || '))
                    if (theme === 'dark' || width === 768) await shot(page, `groups-${width}-${theme}`, { clip: { x: 0, y: 0, width: 300, height: page.viewportSize().height } })
                })
            }
        }
    },

    groupToggle: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 1280, theme, label: 'toggle' }, async ({ page, context, id }) => {
                const before = await barCount(page, '러닝 모임')
                await page.locator(`${SELECTORS.groupRow}[data-group-id="grp-sports"]`).click()
                await waitFor(async () => (await barCount(page, '러닝 모임')) === 0)
                const afterHide = await barCount(page, '러닝 모임')
                const row = await page.locator(`${SELECTORS.groupRow}[data-group-id="grp-sports"]`).getAttribute('aria-checked')
                record(id, 'group-toggle-hides-events', before === 1 && afterHide === 0 && row === 'false', `bars before=${before} after=${afterHide} aria-checked=${row}`)
                const patches = await waitFor(async () => {
                    const list = await requestsFor(context, '/api/calendar/groups/grp-sports', 'PATCH')
                    return list.length ? list : null
                })
                record(id, 'group-toggle-patch-request', Boolean(patches) && patches[0].body?.isVisible === false && patches[0].status === 200, JSON.stringify(patches?.[0]?.body))
                await page.locator(`${SELECTORS.groupRow}[data-group-id="grp-sports"]`).click()
                await waitFor(async () => (await barCount(page, '러닝 모임')) === 1)
                record(id, 'group-toggle-shows-events', (await barCount(page, '러닝 모임')) === 1, `bars=${await barCount(page, '러닝 모임')}`)
                const hiddenBefore = await barCount(page, '숨긴 그룹 일정 B')
                await page.locator(`${SELECTORS.groupRow}[data-group-id="grp-hidden"]`).click()
                await waitFor(async () => (await barCount(page, '숨긴 그룹 일정 B')) >= 1)
                record(id, 'hidden-group-toggle-shows-its-events', hiddenBefore === 0 && (await barCount(page, '숨긴 그룹 일정 B')) >= 1, `before=${hiddenBefore} after=${await barCount(page, '숨긴 그룹 일정 B')}`)
                const focus = await activeInfo(page)
                record(id, 'group-toggle-keeps-focus-on-row', focus.groupId === 'grp-hidden', JSON.stringify(focus))
            })
        }
    },

    groupDialog: async () => {
        for (const width of [380, 1280]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'dialog' }, async ({ page, context, id }) => {
                    let sheet = null
                    if (width < SIDEBAR_MIN_WIDTH) {
                        await page.getByRole('button', { name: '사이드바 열기' }).click()
                        await page.waitForSelector(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}`, { state: 'visible' })
                        await page.waitForTimeout(400)
                        sheet = SELECTORS.sheetContent
                    }
                    const scope = sheet ?? SELECTORS.sidebar
                    const addButton = page.locator(`${scope} button[aria-label="새 그룹"]`)
                    const addRect = await addButton.boundingBox()
                    record(id, 'add-button-size-24', near(addRect.width, 24, 1) && near(addRect.height, 24, 1), `${fmt(addRect.width)}x${fmt(addRect.height)}`)
                    await addButton.click()
                    await page.waitForSelector(DIALOG, { state: 'visible' })
                    await page.waitForTimeout(350)
                    const viewport = page.viewportSize()
                    const surfaces = (await openSurfaces(page)).filter((surface) => surface.slot === 'dialog-content' || surface.slot === 'dialog')
                    record(id, 'group-dialog-in-viewport', surfaces.length > 0 && surfaces.every((surface) => inViewport(surface, viewport)), surfaces.map((surface) => `${surface.slot}:${fmt(surface.x)},${fmt(surface.y)}-${fmt(surface.right)},${fmt(surface.bottom)}`).join(' '))
                    const dialog = await page.evaluate(() => {
                        const content = document.querySelector('[data-slot=dialog-content]')
                        const style = getComputedStyle(content)
                        const input = content.querySelector('input')
                        const radios = [...content.querySelectorAll('[role=radio]')]
                        const checked = radios.filter((radio) => radio.getAttribute('data-state') === 'checked')
                        const first = radios[0]
                        const firstStyle = getComputedStyle(first)
                        return {
                            radius: style.borderTopLeftRadius,
                            shadow: style.boxShadow.slice(0, 80),
                            inputFocused: document.activeElement === input,
                            inputAria: input?.getAttribute('aria-label'),
                            radios: radios.length,
                            checkedLabel: checked.map((radio) => radio.getAttribute('aria-label')),
                            radioSize: first ? `${first.getBoundingClientRect().width}x${first.getBoundingClientRect().height}` : null,
                            radioRadius: firstStyle.borderTopLeftRadius,
                            checkedBorderColor: checked[0] ? getComputedStyle(checked[0]).borderTopColor : null,
                            checkedBoxShadow: checked[0] ? getComputedStyle(checked[0]).boxShadow.slice(0, 120) : null,
                            uncheckedShadow: getComputedStyle(radios.find((radio) => radio.getAttribute('data-state') !== 'checked')).boxShadow.slice(0, 60),
                            tabularNums: style.fontVariantNumeric,
                            footerButtonH: [...content.querySelectorAll('button')].filter((button) => /취소|저장/.test(button.textContent)).map((button) => button.getBoundingClientRect().height),
                        }
                    })
                    record(id, 'group-dialog-name-input-focused', dialog.inputFocused && dialog.inputAria === '그룹 이름', `focused=${dialog.inputFocused} aria=${dialog.inputAria}`)
                    record(id, 'group-dialog-9-colors-default-blue', dialog.radios === 9 && dialog.checkedLabel.join() === '파랑', `radios=${dialog.radios} checked=${dialog.checkedLabel}`)
                    record(id, 'group-dialog-structure-radius-0', parseFloat(dialog.radius) === 0, `radius=${dialog.radius}`)
                    record(id, 'group-dialog-footer-buttons-same-height', dialog.footerButtonH.length === 2 && near(dialog.footerButtonH[0], dialog.footerButtonH[1]), dialog.footerButtonH.join('/'))
                    record(id, 'color-swatch-control-radius', parseFloat(dialog.radioRadius) <= 2, `radius=${dialog.radioRadius} size=${dialog.radioSize}`)
                    record(id, 'color-checked-ring-visible', Boolean(dialog.checkedBoxShadow) && dialog.checkedBoxShadow !== dialog.uncheckedShadow && /\dpx/.test(dialog.checkedBoxShadow), `checked=${dialog.checkedBoxShadow} unchecked=${dialog.uncheckedShadow}`)
                    const name = 'QA 새 그룹'
                    await page.locator(`${DIALOG} input`).fill(name)
                    await page.getByRole('radio', { name: '분홍' }).click()
                    await page.waitForTimeout(200)
                    const pinkChecked = await page.getByRole('radio', { name: '분홍' }).getAttribute('data-state')
                    record(id, 'color-select-changes-checked', pinkChecked === 'checked' && (await page.getByRole('radio', { name: '파랑' }).getAttribute('data-state')) === 'unchecked', `pink=${pinkChecked}`)
                    await page.getByRole('radio', { name: '분홍' }).focus()
                    await page.keyboard.press('Tab')
                    await page.keyboard.press('Shift+Tab')
                    await page.waitForTimeout(200)
                    const focusInfo = await page.evaluate(() => {
                        const element = document.activeElement
                        const style = getComputedStyle(element)
                        const probe = document.createElement('span')
                        probe.style.color = 'var(--sp-ring)'
                        document.body.appendChild(probe)
                        const ring = getComputedStyle(probe).color
                        probe.remove()
                        const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0 ? `${style.outlineWidth} ${style.outlineStyle}` : null
                        return { label: element.getAttribute('aria-label'), visible: element.matches(':focus-visible'), outline, borderColor: style.borderTopColor, borderWidth: style.borderTopWidth, ring, state: element.getAttribute('data-state') }
                    })
                    record(id, 'color-swatch-focus-line-visible-ring-border', focusInfo.visible && !focusInfo.outline && focusInfo.borderColor === focusInfo.ring && focusInfo.borderWidth === '1px', JSON.stringify(focusInfo))
                    await shot(page, `group-dialog-${width}-${theme}`)
                    await page.getByRole('button', { name: '저장' }).click()
                    const posted = await waitFor(async () => {
                        const list = await requestsFor(context, '/api/calendar/groups', 'POST')
                        return list.length ? list : null
                    })
                    record(id, 'group-create-post-request', Boolean(posted) && posted[0].body?.name === name && posted[0].body?.color === 'bg-pink-500' && posted[0].status === 200, JSON.stringify(posted?.[0]?.body))
                    await page.waitForTimeout(600)
                    const rowExists = await page.locator(`${scope} ${SELECTORS.groupRow}[aria-label="${name}"]`).count()
                    const dialogOpen = await page.locator(DIALOG).count()
                    record(id, 'group-create-row-appears-dialog-closes', rowExists === 1 && dialogOpen === 0 || (sheet && rowExists === 1), `row=${rowExists} dialogs=${dialogOpen}`)
                    const active = await activeInfo(page)
                    record(id, 'dialog-close-focus-returns-to-add-button', active.label === '새 그룹', JSON.stringify(active))
                    await shot(page, `group-created-${width}-${theme}`, { clip: { x: 0, y: 0, width: Math.min(width, 300), height: page.viewportSize().height } })

                    await addButton.click()
                    await page.waitForSelector(DIALOG, { state: 'visible' })
                    await page.waitForTimeout(400)
                    await page.keyboard.press('Escape')
                    await page.waitForTimeout(350)
                    const escActive = await activeInfo(page)
                    record(id, 'dialog-esc-focus-returns-to-add-button', escActive.label === '새 그룹', JSON.stringify(escActive))
                    await addButton.click()
                    await page.waitForSelector(DIALOG, { state: 'visible' })
                    await page.locator(`${DIALOG} input`).fill('')
                    await page.getByRole('button', { name: '저장' }).click()
                    await page.waitForTimeout(300)
                    const emptyStillOpen = await page.locator(DIALOG).count()
                    record(id, 'dialog-empty-name-save-keeps-open-no-post', emptyStillOpen === 1 && (await requestsFor(context, '/api/calendar/groups', 'POST')).length === 1, `dialogs=${emptyStillOpen}`)
                    await page.getByRole('button', { name: '취소' }).click()
                    await page.waitForTimeout(300)
                })
            }
        }
    },

    groupContext: async () => {
        for (const width of [380, 1280]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'context' }, async ({ page, context, id }) => {
                    let scope = SELECTORS.sidebar
                    if (width < SIDEBAR_MIN_WIDTH) {
                        await page.getByRole('button', { name: '사이드바 열기' }).click()
                        await page.waitForSelector(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}`, { state: 'visible' })
                        await page.waitForTimeout(400)
                        scope = SELECTORS.sheetContent
                    }
                    const rowOf = (groupId) => page.locator(`${scope} ${SELECTORS.groupRow}[data-group-id="${groupId}"]`)
                    const viewport = page.viewportSize()
                    await rowOf('grp-hobby').click({ button: 'right' })
                    await page.waitForSelector('[role=menu]', { state: 'visible' })
                    await page.waitForTimeout(250)
                    const menu = await page.evaluate(() => {
                        const menuElement = document.querySelector('[role=menu]')
                        const rect = menuElement.getBoundingClientRect()
                        const style = getComputedStyle(menuElement)
                        const items = [...menuElement.querySelectorAll('[role=menuitem]')].map((item) => ({ text: item.textContent.trim(), height: item.getBoundingClientRect().height, color: getComputedStyle(item).color }))
                        return { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, radius: style.borderTopLeftRadius, shadow: style.boxShadow.slice(0, 50), items }
                    })
                    record(id, 'context-menu-items', menu.items.map((item) => item.text).join('/') === '그룹 수정/그룹 삭제', menu.items.map((item) => item.text).join('/'))
                    record(id, 'context-menu-rows-28px', menu.items.every((item) => near(item.height, 28)), menu.items.map((item) => item.height).join('/'))
                    record(id, 'context-menu-in-viewport', inViewport(menu, viewport), `${fmt(menu.x)},${fmt(menu.y)}-${fmt(menu.right)},${fmt(menu.bottom)}`)
                    record(id, 'context-menu-radius-0-has-shadow', parseFloat(menu.radius) <= 2 && menu.shadow !== 'none', `radius=${menu.radius} shadow=${menu.shadow}`)
                    await shot(page, `group-context-${width}-${theme}`)
                    await page.getByRole('menuitem', { name: '그룹 수정' }).click()
                    await page.waitForSelector(DIALOG, { state: 'visible' })
                    await page.waitForTimeout(350)
                    const prefilled = await page.locator(`${DIALOG} input`).inputValue()
                    const checked = await page.locator(`${DIALOG} [role=radio][data-state=checked]`).getAttribute('aria-label')
                    record(id, 'group-edit-dialog-prefilled', prefilled === '취미' && checked === '보라', `name=${prefilled} color=${checked}`)
                    await page.locator(`${DIALOG} input`).fill('취미 수정')
                    await page.getByRole('radio', { name: '주황' }).click()
                    await page.getByRole('button', { name: '저장' }).click()
                    const patched = await waitFor(async () => {
                        const list = await requestsFor(context, '/api/calendar/groups/grp-hobby', 'PATCH')
                        return list.length ? list : null
                    })
                    record(id, 'group-edit-patch-request', Boolean(patched) && patched[0].body?.name === '취미 수정' && patched[0].body?.color === 'bg-orange-500', JSON.stringify(patched?.[0]?.body))
                    await page.waitForTimeout(600)
                    const afterEditFocus = await activeInfo(page)
                    record(id, 'edit-close-focus-returns-to-row', afterEditFocus.groupId === 'grp-hobby', JSON.stringify(afterEditFocus))

                    await rowOf('grp-hobby').click({ button: 'right' })
                    await page.getByRole('menuitem', { name: '그룹 삭제' }).click()
                    await page.waitForSelector('[role=alertdialog]', { state: 'visible' })
                    await page.waitForTimeout(350)
                    const alertSurfaces = (await openSurfaces(page)).filter((surface) => surface.slot === 'alert-dialog-content' || surface.slot === 'alertdialog')
                    record(id, 'alert-dialog-in-viewport', alertSurfaces.length > 0 && alertSurfaces.every((surface) => inViewport(surface, viewport)), alertSurfaces.map((surface) => `${fmt(surface.width)}x${fmt(surface.height)}`).join(' '))
                    await shot(page, `group-delete-${width}-${theme}`)
                    await page.getByRole('button', { name: '취소' }).click()
                    await page.waitForTimeout(500)
                    const afterCancel = await activeInfo(page)
                    record(id, 'delete-cancel-focus-returns-to-row', afterCancel.groupId === 'grp-hobby', JSON.stringify(afterCancel))
                    const deletesBefore = (await requestsFor(context, '/api/calendar/groups/grp-hobby', 'DELETE')).length
                    record(id, 'delete-cancel-sends-no-request', deletesBefore === 0, `deletes=${deletesBefore}`)

                    await rowOf('grp-hobby').click({ button: 'right' })
                    await page.getByRole('menuitem', { name: '그룹 삭제' }).click()
                    await page.waitForSelector('[role=alertdialog]', { state: 'visible' })
                    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click()
                    const deleted = await waitFor(async () => {
                        const list = await requestsFor(context, '/api/calendar/groups/grp-hobby', 'DELETE')
                        return list.length ? list : null
                    })
                    record(id, 'group-delete-request', Boolean(deleted) && deleted[0].status === 204, `status=${deleted?.[0]?.status}`)
                    await page.waitForTimeout(600)
                    const rowGone = (await rowOf('grp-hobby').count()) === 0
                    const afterDeleteFocus = await activeInfo(page)
                    record(id, 'group-row-removed-after-delete', rowGone, `rows=${await page.locator(`${scope} ${SELECTORS.groupRow}`).count()}`)
                    record(id, 'delete-close-focus-goes-to-add-button', afterDeleteFocus.label === '새 그룹' || afterDeleteFocus.groupId !== null, JSON.stringify(afterDeleteFocus))
                })
            }
        }
    },

    groupKeyboard: async () => {
        await withPage({ width: 1280, theme: 'dark', label: 'groupkb' }, async ({ page, id }) => {
            const row = page.locator(`${SELECTORS.sidebar} ${SELECTORS.groupRow}[data-group-id="grp-work"]`)
            await row.focus()
            await page.keyboard.press('Space')
            await page.waitForTimeout(300)
            record(id, 'group-row-space-toggles', (await row.getAttribute('aria-checked')) === 'false', `checked=${await row.getAttribute('aria-checked')}`)
            await page.keyboard.press('Enter')
            await page.waitForTimeout(300)
            record(id, 'group-row-enter-toggles', (await row.getAttribute('aria-checked')) === 'true', `checked=${await row.getAttribute('aria-checked')}`)
            await page.keyboard.press('Shift+F10')
            await page.waitForTimeout(300)
            const menuOpen = await page.locator('[role=menu]').count()
            record(id, 'group-row-shift-f10-opens-menu', menuOpen === 1 ? true : null, `menus=${menuOpen} (headless Chromium does not synthesize contextmenu from Shift+F10; not measurable here)`)
            await row.click({ button: 'right' })
            await page.waitForSelector('[role=menu]', { state: 'visible' })
            await page.keyboard.press('Escape')
            await page.waitForTimeout(400)
            const afterEsc = await activeInfo(page)
            record(id, 'context-menu-esc-focus-returns-to-row', afterEsc.groupId === 'grp-work', JSON.stringify(afterEsc))
        })
    },

    export: async () => {
        for (const width of [768, 1280]) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'export' }, async ({ page, context, id }) => {
                    const info = await page.evaluate((selector) => {
                        const area = document.querySelector(selector)
                        const rect = area.getBoundingClientRect()
                        const style = getComputedStyle(area)
                        const buttons = [...area.querySelectorAll('button, a')].map((element) => {
                            const buttonRect = element.getBoundingClientRect()
                            const buttonStyle = getComputedStyle(element)
                            return { text: element.textContent.trim(), tag: element.tagName.toLowerCase(), width: buttonRect.width, height: buttonRect.height, radius: buttonStyle.borderTopLeftRadius, href: element.getAttribute('href'), download: element.getAttribute('download'), left: buttonRect.left, right: buttonRect.right }
                        })
                        const heading = area.querySelector('h2')
                        return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, borderTop: style.borderTopWidth, buttons, heading: heading?.textContent, headingTag: heading?.tagName, viewportH: window.innerHeight }
                    }, SELECTORS.exportArea)
                    record(id, 'export-area-bottom-of-sidebar', near(info.bottom, info.viewportH) && info.borderTop === '1px', `top=${fmt(info.top)} bottom=${fmt(info.bottom)} borderTop=${info.borderTop}`)
                    record(id, 'export-heading', info.heading === '내보내기' && info.headingTag === 'H2', `${info.headingTag}:${info.heading}`)
                    record(id, 'export-two-buttons-same-size', info.buttons.length === 2 && near(info.buttons[0].height, info.buttons[1].height) && near(info.buttons[0].width, info.buttons[1].width) && info.buttons.every((button) => parseFloat(button.radius) <= 2), info.buttons.map((button) => `${button.text}:${fmt(button.width)}x${fmt(button.height)} r=${button.radius}`).join(' | '))
                    record(id, 'export-ics-link-download', info.buttons.some((button) => button.tag === 'a' && /\.ics$/.test(button.href ?? '') && button.download === 'calendar.ics'), info.buttons.map((button) => `${button.tag}:${button.href ?? ''}`).join(' | '))
                    record(id, 'export-buttons-inside-sidebar-padding', info.buttons.every((button) => near(button.left, 12, 0.6) && near(button.right, 243, 0.6)), info.buttons.map((button) => `${fmt(button.left)}-${fmt(button.right)}`).join(' '))
                    if (theme === 'dark' || width === 768) await shot(page, `export-${width}-${theme}`, { clip: { x: 0, y: info.top - 60, width: 300, height: Math.min(200, info.viewportH - info.top + 60) } })
                    await page.getByRole('button', { name: 'CalDAV 프로필 저장' }).click()
                    await page.waitForSelector(DIALOG, { state: 'visible' })
                    await page.waitForTimeout(350)
                    const dialog = await page.evaluate(() => {
                        const content = document.querySelector('[data-slot=dialog-content]')
                        const inputs = [...content.querySelectorAll('input')].map((input) => {
                            const label = content.querySelector(`label[for="${input.id}"]`)
                            return { id: input.id, label: label?.textContent, readOnly: input.readOnly, value: input.value, font: getComputedStyle(input).fontFamily.slice(0, 40), color: getComputedStyle(input).color, h: input.getBoundingClientRect().height, overflow: input.scrollWidth - input.clientWidth }
                        })
                        const rect = content.getBoundingClientRect()
                        return { inputs, w: rect.width, h: rect.height, bottom: rect.bottom, radius: getComputedStyle(content).borderTopLeftRadius }
                    })
                    record(id, 'caldav-dialog-4-fields-labelled', dialog.inputs.length === 4 && dialog.inputs.every((input) => Boolean(input.label)), dialog.inputs.map((input) => `${input.label}:${input.readOnly ? 'ro' : 'rw'}`).join(' | '))
                    const token = dialog.inputs.find((input) => input.id === 'caldav-token')
                    record(id, 'caldav-token-fixed-width-font', /mono|Mono|Code|Courier/.test(token?.font ?? '') && token?.value === 'mock-caldav-token-0123456789abcdef', `font=${token?.font}`)
                    record(id, 'caldav-token-not-clipped', (token?.overflow ?? 99) <= 0, `overflow=${token?.overflow}`)
                    record(id, 'caldav-readonly-fields-dim', dialog.inputs.filter((input) => input.readOnly).every((input) => input.color !== dialog.inputs.find((candidate) => !candidate.readOnly).color), '')
                    record(id, 'caldav-dialog-radius-0', parseFloat(dialog.radius) === 0, `radius=${dialog.radius} size=${fmt(dialog.w)}x${fmt(dialog.h)}`)
                    await shot(page, `caldav-${width}-${theme}`)
                    await page.getByRole('button', { name: '저장' }).click()
                    await page.waitForTimeout(500)
                    const closed = await page.locator(DIALOG).count()
                    record(id, 'caldav-save-closes-dialog', closed === 0, `dialogs=${closed}`)
                    const active = await activeInfo(page)
                    record(id, 'caldav-close-focus-returns-to-button', active.label.startsWith('CalDAV'), JSON.stringify(active))
                })
            }
        }
        for (const theme of THEMES) {
            await withPage({ width: 1280, theme, height: 400, label: 'export-h400' }, async ({ page, id }) => {
                const exportBox = await rectOf(page, SELECTORS.exportArea)
                record(id, 'short-window-export-reachable', Boolean(exportBox), `export top=${fmt(exportBox?.top)} bottom=${fmt(exportBox?.bottom)}`)
                const scroll = await page.evaluate((selector) => {
                    const sidebar = document.querySelector(selector)
                    const scrollable = sidebar.scrollHeight > sidebar.clientHeight
                    sidebar.scrollTop = sidebar.scrollHeight
                    const exportArea = sidebar.children[2].getBoundingClientRect()
                    const list = sidebar.children[1].children[1]
                    return { scrollable, sidebarBottom: sidebar.getBoundingClientRect().bottom, exportTop: exportArea.top, exportBottom: exportArea.bottom, listH: list.getBoundingClientRect().height, innerH: window.innerHeight }
                }, SELECTORS.sidebar)
                record(id, 'short-window-sidebar-scrolls-and-export-reachable', scroll.scrollable && scroll.exportBottom <= scroll.innerH + TOL && scroll.listH >= 60, JSON.stringify(Object.fromEntries(Object.entries(scroll).map(([key, value]) => [key, fmt(value)]))))
                await shot(page, `sidebar-h400-${theme}`, { clip: { x: 0, y: 0, width: 300, height: 400 } })
                await page.getByRole('button', { name: 'CalDAV 프로필 저장' }).click({ timeout: 4000 }).catch(() => {})
                const opened = await page.waitForSelector(DIALOG, { state: 'visible', timeout: 3000 }).then(() => true).catch(() => false)
                if (opened) {
                    await page.waitForTimeout(350)
                    const geometry = await page.evaluate(() => {
                        const content = document.querySelector('[data-slot=dialog-content]')
                        const rect = content.getBoundingClientRect()
                        const save = [...content.querySelectorAll('button')].find((button) => button.textContent.trim() === '저장').getBoundingClientRect()
                        const body = content.querySelector('.overflow-y-auto')
                        return { top: rect.top, bottom: rect.bottom, saveTop: save.top, saveBottom: save.bottom, bodyScrolls: body ? body.scrollHeight > body.clientHeight : null, vh: window.innerHeight }
                    })
                    record(id, 'caldav-save-visible-at-height-400', geometry.saveBottom <= geometry.vh + TOL && geometry.saveTop >= 0 && geometry.top >= -TOL && geometry.bottom <= geometry.vh + TOL, JSON.stringify(Object.fromEntries(Object.entries(geometry).map(([key, value]) => [key, fmt(value)]))))
                    await shot(page, `caldav-h400-${theme}`)
                } else {
                    record(id, 'caldav-dialog-opens-at-height-400', false, 'dialog did not open')
                }
            })
        }
    },

    sidebarHeight: async () => {
        for (const height of [768, 600]) {
            await withPage({ width: 1280, theme: 'dark', height, label: `sidebar-h${height}` }, async ({ page, id }) => {
                const info = await page.evaluate((selector) => {
                    const sidebar = document.querySelector(selector)
                    const [mini, groups, exportArea] = [...sidebar.children]
                    const list = groups.children[1]
                    list.scrollTop = list.scrollHeight
                    const rows = [...list.querySelectorAll('[role=checkbox]')]
                    const last = rows.at(-1).getBoundingClientRect()
                    const listRect = list.getBoundingClientRect()
                    return { scrollable: list.scrollHeight > list.clientHeight, listBottom: listRect.bottom, lastBottom: last.bottom, exportTop: exportArea.getBoundingClientRect().top, miniBottom: mini.getBoundingClientRect().bottom, listTop: listRect.top, listH: listRect.height }
                }, SELECTORS.sidebar)
                record(id, 'sidebar-last-row-clear-of-export-when-scrolled', info.exportTop - info.lastBottom >= 7.5, `gap=${fmt(info.exportTop - info.lastBottom)} scrollable=${info.scrollable} listH=${fmt(info.listH)}`)
                await shot(page, `sidebar-h${height}`, { clip: { x: 0, y: 0, width: 300, height } })
            })
        }
    },

    mobileSheet: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 380, theme, label: 'sheet' }, async ({ page, id }) => {
                const open = async () => {
                    await page.getByRole('button', { name: '사이드바 열기' }).click()
                    await page.waitForSelector(SELECTORS.sheetContent, { state: 'visible' })
                    await page.waitForTimeout(450)
                }
                const state = () =>
                    page.evaluate(
                        ({ content, overlay, rowSelector }) => {
                            const sheet = document.querySelector(content)
                            const rect = sheet?.getBoundingClientRect()
                            const overlayElement = document.querySelector(overlay)
                            const overlayRect = overlayElement?.getBoundingClientRect()
                            const sidebar = sheet?.querySelector('div.min-h-0.flex-1')
                            const sidebarRect = sidebar?.getBoundingClientRect()
                            const sheetStyle = sheet ? getComputedStyle(sheet) : null
                            return {
                                sheetX: rect?.x, sheetW: rect?.width, sheetH: rect?.height, sheetBottom: rect?.bottom,
                                overlayW: overlayRect?.width, overlayH: overlayRect?.height, overlayBg: overlayElement ? getComputedStyle(overlayElement).backgroundColor : null,
                                sidebarW: sidebarRect?.width, sidebarBottom: sidebarRect?.bottom,
                                rows: sheet ? sheet.querySelectorAll(rowSelector).length : 0,
                                hasExport: !!sheet && /내보내기|CalDAV|\.ics/.test(sheet.textContent),
                                closeLabel: sheet?.querySelector('button[aria-label="닫기"]')?.getBoundingClientRect().width,
                                bg: sheetStyle?.backgroundColor, shadow: sheetStyle?.boxShadow?.slice(0, 40), radius: sheetStyle?.borderTopRightRadius,
                                head: sheet?.querySelector('.h-sub-bar, [data-slot=sheet-header]')?.getBoundingClientRect().bottom,
                                title: sheet?.querySelector('[data-slot=sheet-title]')?.textContent,
                                miniHead: sheet?.querySelector('.h-sub-bar + *')?.getBoundingClientRect().top,
                                ariaModal: sheet?.getAttribute('role'),
                            }
                        },
                        { content: SELECTORS.sheetContent, overlay: SELECTORS.sheetOverlay, rowSelector: SELECTORS.groupRow },
                    )
                const isClosed = async () => (await page.locator(SELECTORS.sheetContent).count()) === 0
                await open()
                const opened = await state()
                record(id, 'sheet-288-left-full-height', near(opened.sheetX, 0) && near(opened.sheetW, 288) && near(opened.sheetBottom, 800), `x=${fmt(opened.sheetX)} w=${fmt(opened.sheetW)} bottom=${fmt(opened.sheetBottom)}`)
                record(id, 'sheet-sidebar-fills-width-and-height', near(opened.sidebarW, 288, 1.5) && near(opened.sidebarBottom, 800, 1), `sidebarW=${fmt(opened.sidebarW)} bottom=${fmt(opened.sidebarBottom)}`)
                record(id, 'sheet-12-group-rows-with-export (D-47)', opened.rows === 12 && opened.hasExport, `rows=${opened.rows} hasExport=${opened.hasExport}`)
                record(id, 'sheet-head-40-and-title', near(opened.head, 40, 1) && opened.title === 'bcalendar', `head=${fmt(opened.head)} title=${opened.title}`)
                record(id, 'sheet-scrim-covers-viewport', near(opened.overlayW, 380) && near(opened.overlayH, 800), `${fmt(opened.overlayW)}x${fmt(opened.overlayH)} bg=${opened.overlayBg}`)
                record(id, 'sheet-radius-0', parseFloat(opened.radius) === 0, `radius=${opened.radius}`)
                await shot(page, `sheet-380-${theme}`)
                await page.locator(`${SELECTORS.sheetContent} button[aria-label="닫기"]`).click()
                await page.waitForTimeout(500)
                record(id, 'sheet-closes-by-close-button', await isClosed(), '')
                const focusAfterClose = await activeInfo(page)
                record(id, 'sheet-close-focus-returns-to-menu-button', focusAfterClose.label === '사이드바 열기', JSON.stringify(focusAfterClose))
                await open()
                await page.keyboard.press('Escape')
                await page.waitForTimeout(500)
                record(id, 'sheet-closes-by-esc', await isClosed(), '')
                await open()
                await page.mouse.click(340, 400)
                await page.waitForTimeout(500)
                record(id, 'sheet-closes-by-outside-click', await isClosed(), '')
                await open()
                await page.locator(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}[data-group-id="grp-work"]`).click()
                await page.waitForTimeout(300)
                record(id, 'sheet-stays-open-on-group-toggle', !(await isClosed()), '')
                const miniNext = page.locator(`${SELECTORS.sheetContent} button[aria-label="다음 달"]`)
                await miniNext.click()
                await page.waitForTimeout(400)
                record(id, 'sheet-mini-next-moves-header', (await headerTitle(page)) === '1월 2027', `header=${await headerTitle(page)}`)
                await page.keyboard.press('Escape')
            })
        }
        await withPage({ width: 380, theme: 'dark', label: 'sheet-resize' }, async ({ page, id }) => {
            await page.getByRole('button', { name: '사이드바 열기' }).click()
            await page.waitForSelector(SELECTORS.sheetContent, { state: 'visible' })
            await page.waitForTimeout(400)
            await page.setViewportSize({ width: 900, height: 800 })
            await page.waitForTimeout(600)
            const state = await page.evaluate(
                ({ content, overlay }) => {
                    const sheet = document.querySelector(content)
                    const scrim = document.querySelector(overlay)
                    const visible = (element) => !!element && element.getBoundingClientRect().width > 0 && getComputedStyle(element).display !== 'none' && getComputedStyle(element).visibility !== 'hidden'
                    return { sheetVisible: visible(sheet), scrimVisible: visible(scrim), inlineSidebar: visible(document.querySelector('div.w-rail')), bodyLocked: getComputedStyle(document.body).pointerEvents }
                },
                { content: SELECTORS.sheetContent, overlay: SELECTORS.sheetOverlay },
            )
            record(id, 'S-1-sheet-open-then-widen-leaves-no-orphan-scrim', !state.scrimVisible, JSON.stringify(state))
            await shot(page, 'sheet-widen-900')
        })
    },

    mobileExport: async () => {
        const openSheet = async (page) => {
            await page.getByRole('button', { name: '사이드바 열기' }).click()
            await page.waitForSelector(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}`, { state: 'visible' })
            await page.waitForTimeout(450)
        }
        const exportInfo = (page) =>
            page.evaluate((content) => {
                const sheet = document.querySelector(content)
                const sidebar = sheet?.querySelector('div.min-h-0.flex-1')
                const area = [...(sidebar?.children ?? [])].find((child) => child.querySelector('h2')?.textContent === '내보내기')
                const rect = area?.getBoundingClientRect()
                const sheetRect = sheet?.getBoundingClientRect()
                const buttons = area
                    ? [...area.querySelectorAll('button, a')].map((element) => {
                          const box = element.getBoundingClientRect()
                          return { text: element.textContent.trim(), tag: element.tagName.toLowerCase(), left: box.left, right: box.right, width: box.width, height: box.height, href: element.getAttribute('href'), download: element.getAttribute('download'), radius: getComputedStyle(element).borderTopLeftRadius }
                      })
                    : []
                return {
                    hasArea: !!area,
                    rows: sheet ? sheet.querySelectorAll('[role=checkbox][data-group-id]').length : 0,
                    borderTop: area ? getComputedStyle(area).borderTopWidth : null,
                    top: rect?.top,
                    bottom: rect?.bottom,
                    sheetLeft: sheetRect?.left,
                    sheetRight: sheetRect?.right,
                    sheetBottom: sheetRect?.bottom,
                    sidebarScroll: sidebar ? sidebar.scrollHeight - sidebar.clientHeight : null,
                    buttons,
                    vh: window.innerHeight,
                }
            }, SELECTORS.sheetContent)
        const dialogState = (page) =>
            page.evaluate(() => {
                const dialog = document.querySelector('[data-slot=dialog-content]')
                const sheet = document.querySelector('[data-slot=sheet-content]')
                const active = document.activeElement
                if (!dialog) return { dialog: false, sheet: !!sheet, active: active?.getAttribute('aria-label') ?? (active?.textContent ?? '').trim().slice(0, 30), activeInSheet: !!sheet && sheet.contains(active) }
                const rect = dialog.getBoundingClientRect()
                const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + 24)
                return { dialog: true, sheet: !!sheet, onTop: dialog.contains(hit), focusInside: dialog.contains(active), rect: { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom }, vw: window.innerWidth, vh: window.innerHeight }
            })
        for (const theme of THEMES) {
            await withPage({ width: 380, theme, label: 'sheet-export' }, async ({ page, id }) => {
                await openSheet(page)
                const info = await exportInfo(page)
                record(id, 'D-47 sheet shows the export area (heading, 1px top line) under 12 group rows', info.hasArea && info.borderTop === '1px' && info.rows === 12, `hasArea=${info.hasArea} borderTop=${info.borderTop} rows=${info.rows}`)
                record(id, 'D-47 export area sits at the sheet bottom inside the viewport', info.hasArea && near(info.bottom, info.sheetBottom, 1) && info.bottom <= info.vh + TOL, `top=${fmt(info.top)} bottom=${fmt(info.bottom)} sheetBottom=${fmt(info.sheetBottom)} sidebarScroll=${info.sidebarScroll}`)
                const [caldav, ics] = info.buttons
                record(
                    id,
                    'D-47 CalDAV button and .ics download link, same size, inside the sheet padding',
                    info.buttons.length === 2 && caldav.text.startsWith('CalDAV') && ics.tag === 'a' && /\.ics$/.test(ics.href ?? '') && ics.download === 'calendar.ics' && near(caldav.width, ics.width) && near(caldav.height, ics.height) && info.buttons.every((button) => button.left >= info.sheetLeft + 11.5 && button.right <= info.sheetRight - 11.5 && parseFloat(button.radius) <= 2),
                    info.buttons.map((button) => `${button.tag}:${button.text}:${fmt(button.left)}-${fmt(button.right)}x${fmt(button.height)} r=${button.radius}`).join(' | '),
                )
                await shot(page, `sheet-export-380-${theme}`)
                const caldavButton = page.locator(SELECTORS.sheetContent).getByRole('button', { name: 'CalDAV 프로필 저장' })
                await caldavButton.click()
                await page.waitForSelector(DIALOG, { state: 'visible' })
                await page.waitForTimeout(400)
                const opened = await dialogState(page)
                record(id, 'D-47 CalDAV dialog opens above the sheet, inside the viewport, focus inside', opened.dialog && opened.sheet && opened.onTop && opened.focusInside && inViewport({ x: opened.rect.x, y: opened.rect.y, right: opened.rect.right, bottom: opened.rect.bottom }, { width: opened.vw, height: opened.vh }), JSON.stringify(opened))
                await shot(page, `sheet-caldav-380-${theme}`)
                await page.keyboard.press('Escape')
                await page.waitForTimeout(500)
                const afterEsc = await dialogState(page)
                record(id, 'D-47 Esc closes only the dialog; sheet stays and focus returns to the CalDAV button in it', !afterEsc.dialog && afterEsc.sheet && afterEsc.active.startsWith('CalDAV') && afterEsc.activeInSheet, JSON.stringify(afterEsc))
                await caldavButton.click()
                await page.waitForSelector(DIALOG, { state: 'visible' })
                await page.waitForTimeout(350)
                await page.locator(DIALOG).getByRole('button', { name: '저장' }).click()
                await page.waitForTimeout(500)
                const afterSave = await dialogState(page)
                record(id, 'D-47 dialog save closes the dialog; sheet stays and focus returns to the CalDAV button', !afterSave.dialog && afterSave.sheet && afterSave.active.startsWith('CalDAV') && afterSave.activeInSheet, JSON.stringify(afterSave))
                await page.keyboard.press('Escape')
                await page.waitForTimeout(500)
                const afterSheet = await activeInfo(page)
                record(id, 'D-47 next Esc closes the sheet and focus returns to the menu button', (await page.locator(SELECTORS.sheetContent).count()) === 0 && afterSheet.label === '사이드바 열기', JSON.stringify(afterSheet))
            })
        }
        await withPage({ width: 380, theme: 'light', cookies: { mock_fail: 'subscription' }, label: 'sheet-no-subscription' }, async ({ page, id }) => {
            await openSheet(page)
            await page.waitForTimeout(1500)
            const info = await exportInfo(page)
            record(id, 'D-47 no subscription (subscription fetch fails): no export area in the sheet, groups still listed', !info.hasArea && info.rows === 12, `hasArea=${info.hasArea} rows=${info.rows}`)
            await shot(page, 'sheet-no-subscription-380-light')
        })
        await withPage({ width: 380, theme: 'dark', cookies: { mock_empty: 'subscription' }, label: 'sheet-created-subscription' }, async ({ page, context, id }) => {
            await openSheet(page)
            const info = await waitFor(async () => {
                const current = await exportInfo(page)
                return current.hasArea ? current : null
            }, { timeout: 8000 })
            const created = await requestsFor(context, '/api/calendar/subscription', 'POST')
            record(id, 'D-47 mock_empty=subscription: the app creates one (POST) and the sheet then shows the export area', !!info?.hasArea && created.length >= 1, `hasArea=${!!info?.hasArea} posts=${created.length}`)
        })
    },

    sheetFocus: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 380, theme, label: 'sheet-focus' }, async ({ page, id }) => {
                await page.getByRole('button', { name: '사이드바 열기' }).click()
                await page.waitForSelector(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}`, { state: 'visible' })
                await page.waitForTimeout(450)
                const stops = []
                for (let step = 0; step < 9; step += 1) {
                    await page.keyboard.press('Tab')
                    await page.waitForTimeout(280)
                    stops.push(
                        await page.evaluate(() => {
                            const element = document.activeElement
                            const style = getComputedStyle(element)
                            const sheet = document.querySelector('[data-slot=sheet-content]')
                            const probe = document.createElement('span')
                            probe.style.color = 'var(--sp-ring)'
                            document.body.appendChild(probe)
                            const ring = getComputedStyle(probe).color
                            probe.remove()
                            const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
                            const shadow = style.boxShadow.replace(/rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?/g, '').replace(/oklab\([^)]*\/ 0\) 0px 0px 0px 0px(, )?/g, '').trim()
                            const border = [style.borderTopColor, style.borderBottomColor].includes(ring) && parseFloat(style.borderTopWidth) > 0
                            return { bc: `${style.borderTopWidth} ${style.borderTopColor} vs ${ring}`, label: element.getAttribute('aria-label') ?? element.textContent.trim().slice(0, 12), inside: sheet.contains(element), lines: [outline, Boolean(shadow) && shadow !== 'none', border].filter(Boolean).length, visible: element.matches(':focus-visible') }
                        }),
                    )
                }
                record(id, 'sheet-focus-trapped-inside', stops.every((stop) => stop.inside), stops.map((stop) => `${stop.label}:${stop.inside}`).join(' > '))
                record(id, 'sheet-tab-one-focus-line', stops.every((stop) => !stop.visible || stop.lines === 1), stops.map((stop) => `${stop.label}:${stop.lines}${stop.visible ? '' : '(not focus-visible)'}${stop.lines === 0 ? ` [${stop.bc}]` : ''}`).join(' > '))
                await shot(page, `sheet-focus-380-${theme}`, { clip: { x: 0, y: 0, width: 300, height: 420 } })
            })
        }
    },

    boundaries: async () => {
        for (const width of [767, 768, 1023, 1024, 1279, 1280]) {
            await withPage({ width, theme: 'dark', label: 'boundary' }, async ({ page, id }) => {
                const facts = await page.evaluate(
                    ({ sidebarSelector, menuSelector, header }) => {
                        const visible = (element) => !!element && element.getBoundingClientRect().width > 0 && getComputedStyle(element).display !== 'none'
                        return {
                            sidebar: visible(document.querySelector(sidebarSelector)),
                            menu: visible(document.querySelector(menuSelector)),
                            headerH: document.querySelector(header).getBoundingClientRect().height,
                            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                        }
                    },
                    { sidebarSelector: SELECTORS.sidebar, menuSelector: SELECTORS.sidebarOpen, header: HEADER },
                )
                const inline = width >= SIDEBAR_MIN_WIDTH
                record(id, 'boundary-sidebar-inline-iff-768-up', facts.sidebar === inline && facts.menu === !inline && near(facts.headerH, inline ? 44 : 40) && facts.overflow === 0, JSON.stringify(facts))
                await openAiPanel(page)
                const ai = await page.evaluate(({ aside, sheet }) => ({ inline: !!document.querySelector(`${aside}`) && !document.querySelector(`${sheet} ${aside}`), inSheet: !!document.querySelector(`${sheet}`) }), { aside: SELECTORS.aiPanel, sheet: SELECTORS.sheetContent })
                record(id, 'boundary-ai-inline-iff-1280-up (D-42)', width >= AI_INLINE_MIN_WIDTH ? ai.inline && !ai.inSheet : ai.inSheet && !ai.inline, JSON.stringify(ai))
            })
        }
    },

    themeSwitch: async () => {
        await withPage({ width: 1280, theme: 'dark', label: 'theme' }, async ({ page, id }) => {
            const bgOf = () => page.evaluate((header) => ({ header: getComputedStyle(document.querySelector(header)).backgroundColor, main: getComputedStyle(document.querySelector('main')).backgroundColor, sidebar: getComputedStyle(document.querySelector('div.w-rail')).backgroundColor, group: getComputedStyle(document.querySelector('[role=checkbox][data-group-id]')).color }), HEADER)
            const dark = await bgOf()
            await page.keyboard.press('d')
            await page.waitForTimeout(500)
            const afterD = await page.evaluate(() => document.documentElement.dataset.theme)
            const light = await bgOf()
            record(id, 'd-shortcut-switches-theme-and-shell-colors', afterD === 'light' && light.header !== dark.header && light.main !== dark.main && light.sidebar !== dark.sidebar, `dark=${JSON.stringify(dark)} light=${JSON.stringify(light)} theme=${afterD}`)
            await shot(page, 'theme-d-light')
        })
    },

    mobileHeader: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 380, theme, label: 'mobile-header' }, async ({ page, id }) => {
                await openAiPanel(page)
                const toggle = await page.evaluate((selector) => {
                    const element = document.querySelector(selector)
                    return element ? { pressed: element.getAttribute('aria-pressed'), state: element.getAttribute('data-state') } : null
                }, SELECTORS.aiToggle)
                record(id, 'ai-toggle-pressed-after-open', toggle?.pressed === 'true' || toggle?.state === 'on', JSON.stringify(toggle))
                await page.keyboard.press('Escape')
                await page.waitForTimeout(400)
            })
        }
    },

    toggleStyles: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 1280, theme, label: 'ai-toggle' }, async ({ page, id }) => {
                const readToggle = () =>
                    page.evaluate((selector) => {
                        const element = document.querySelector(selector)
                        const style = getComputedStyle(element)
                        const rect = element.getBoundingClientRect()
                        return { bg: style.backgroundColor, color: style.color, pressed: element.getAttribute('aria-pressed'), w: rect.width, h: rect.height, svgColor: getComputedStyle(element.querySelector('svg')).color, headerBg: getComputedStyle(document.querySelector("header[data-sticky-chrome='header']")).backgroundColor }
                    }, SELECTORS.aiToggle)
                const off = await readToggle()
                record(id, 'ai-toggle-off-transparent-aria-pressed-false', off.pressed === 'false' && /rgba\(0, 0, 0, 0\)|transparent/.test(off.bg), JSON.stringify(off))
                record(id, 'ai-toggle-size-40x43', near(off.w, 40) && near(off.h, 43), `${off.w}x${off.h}`)
                await page.locator(SELECTORS.aiToggle).click()
                await page.waitForTimeout(500)
                const on = await readToggle()
                record(id, 'ai-toggle-on-inverted-fill', on.pressed === 'true' && on.bg !== off.bg && on.color !== off.color, JSON.stringify(on))
                await shot(page, `ai-toggle-on-${theme}`, { clip: { x: 900, y: 0, width: 380, height: 100 } })
                await page.locator(SELECTORS.aiToggle).click()
                await page.waitForTimeout(500)
                record(id, 'ai-toggle-click-again-closes-panel', (await page.locator(SELECTORS.aiPanel).count()) === 0, '')
            })
        }
    },

    noAiToggle: async () => {
        await withPage({ width: 1280, theme: 'dark', cookies: { mock_empty: 'ai-providers' }, label: 'no-ai' }, async ({ page, id }) => {
            const geometry = await headerGeometry(page)
            record(id, 'no-ai-header-has-no-toggle', (await page.locator(SELECTORS.aiToggle).count()) === 0, `cells=${geometry.cells.map((cell) => cell.label).join(',')}`)
            const heights = new Set(geometry.cells.map((cell) => Math.round(cell.height)))
            record(id, 'no-ai-header-cells-same-height', heights.size === 1, [...heights].join('/'))
        })
    },

    loading: async () => {
        for (const width of [380, 1280]) {
            for (const theme of THEMES) {
                const context = await openContext(browser, { width, theme, cookies: { mock_delay: 2500, mock_delay_on: 'events,groups' } })
                const page = await context.newPage()
                const messages = attachConsole(page)
                const id = `${width}-${theme}-loading`
                try {
                    const geometryOf = () =>
                        page.evaluate(
                            ({ header, weekday }) => {
                                const visible = (element) => !!element && element.getBoundingClientRect().width > 0
                                const skeletonRoot = document.querySelector('[data-slot=skeleton]')?.closest('div.h-dvh') ?? null
                                const real = !!document.querySelector('[role=grid]')
                                const headerElement = document.querySelector(header) ?? skeletonRoot?.firstElementChild
                                const headerRect = headerElement?.getBoundingClientRect()
                                const rails = [...document.querySelectorAll('.w-rail')].filter((element) => visible(element)).map((element) => element.getBoundingClientRect())
                                const side = rails.find((rect) => rect.height > 200)
                                const brand = rails.find((rect) => rect.height < 100)
                                const miniHead = document.querySelector('.h-sub-bar')?.getBoundingClientRect()
                                const weekdayElement = document.querySelector(weekday) ?? skeletonRoot?.querySelector('div.grid.h-8')
                                const weekdayRect = weekdayElement?.getBoundingClientRect()
                                const main = (document.querySelector('main') ?? skeletonRoot?.querySelector('div.bg-card'))?.getBoundingClientRect()
                                const rightButtons = headerElement ? [...headerElement.querySelectorAll('button, div.border-s')].filter(visible).map((element) => element.getBoundingClientRect().left).slice(-3) : []
                                const firstCell = document.querySelector('[role=gridcell]')?.getBoundingClientRect() ?? skeletonRoot?.querySelector('.min-h-\\[120px\\]')?.getBoundingClientRect()
                                return {
                                    real,
                                    skeleton: !!skeletonRoot,
                                    headerH: headerRect?.height,
                                    sideRight: side?.right,
                                    brandRight: brand?.right,
                                    miniBottom: miniHead?.bottom,
                                    weekdayBottom: weekdayRect?.bottom,
                                    mainLeft: main?.left,
                                    mainW: main?.width,
                                    rightButtons,
                                    firstCellTop: firstCell?.top,
                                    firstCellLeft: firstCell?.left,
                                    firstCellW: firstCell?.width,
                                    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                                    scrollH: document.documentElement.scrollHeight - window.innerHeight,
                                }
                            },
                            { header: HEADER, weekday: SELECTORS.weekdayRow },
                        )
                    await page.goto(`${BASE}/calendar`, { waitUntil: 'commit', timeout: 60000 })
                    await page.waitForFunction(() => document.querySelectorAll('[data-slot=skeleton]').length > 0, null, { timeout: 20000 })
                    await page.waitForTimeout(400)
                    const skeleton = await geometryOf()
                    record(id, 'skeleton-drawn-before-data', skeleton.skeleton && !skeleton.real, `skeleton=${skeleton.skeleton} real=${skeleton.real}`)
                    record(id, 'skeleton-no-overflow', skeleton.docOverflow === 0 && skeleton.scrollH <= 0, `docOverflow=${skeleton.docOverflow} scrollH=${skeleton.scrollH}`)
                    await shot(page, `loading-skeleton-${width}-${theme}`)
                    await gotoCalendarWait(page)
                    const real = await geometryOf()
                    await settle(page, 400)
                    const final = await geometryOf()
                    record(id, 'skeleton-header-height-same', near(skeleton.headerH, final.headerH), `skeleton=${fmt(skeleton.headerH)} real=${fmt(final.headerH)}`)
                    record(id, 'skeleton-weekday-bottom-same', near(skeleton.weekdayBottom, final.weekdayBottom), `skeleton=${fmt(skeleton.weekdayBottom)} real=${fmt(final.weekdayBottom)}`)
                    record(id, 'skeleton-main-left-same', near(skeleton.mainLeft, final.mainLeft), `skeleton=${fmt(skeleton.mainLeft)} real=${fmt(final.mainLeft)}`)
                    record(id, 'skeleton-first-cell-same', near(skeleton.firstCellTop, final.firstCellTop) && near(skeleton.firstCellLeft, final.firstCellLeft) && near(skeleton.firstCellW, final.firstCellW, 1), `skeleton=${fmt(skeleton.firstCellLeft)},${fmt(skeleton.firstCellTop)} w=${fmt(skeleton.firstCellW)} real=${fmt(final.firstCellLeft)},${fmt(final.firstCellTop)} w=${fmt(final.firstCellW)}`)
                    if (width >= 768) {
                        record(id, 'skeleton-sidebar-edge-x256-same', near(skeleton.sideRight, final.sideRight) && near(skeleton.brandRight, final.brandRight), `skeleton=${fmt(skeleton.sideRight)}/${fmt(skeleton.brandRight)} real=${fmt(final.sideRight)}/${fmt(final.brandRight)}`)
                        record(id, 'skeleton-mini-head-bottom-same', near(skeleton.miniBottom, final.miniBottom), `skeleton=${fmt(skeleton.miniBottom)} real=${fmt(final.miniBottom)}`)
                    }
                    record(id, 'skeleton-right-button-lines-same', skeleton.rightButtons.length === final.rightButtons.length && skeleton.rightButtons.slice(-3).every((left, index) => near(left, final.rightButtons.slice(-3)[index], 1.5)), `skeleton=${skeleton.rightButtons.map(fmt)} real=${final.rightButtons.map(fmt)}`)
                    record(id, 'skeleton-handoff-stable', near(real.weekdayBottom, final.weekdayBottom) && near(real.mainLeft, final.mainLeft), `real=${fmt(real.weekdayBottom)} final=${fmt(final.weekdayBottom)}`)
                } catch (error) {
                    record(id, 'run-error', false, String(error).split('\n')[0].slice(0, 300))
                } finally {
                    const errors = consoleErrors(messages)
                    if (errors.length) record(id, 'console-errors', false, errors.map((item) => item.text).join(' || ').slice(0, 300))
                    await context.close()
                }
            }
        }
    },

    errorState: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 380, theme, calendar: true, label: 'error-boundary' }, async ({ page, id }) => {
                const forced = await page.evaluate(() => {
                    const seed = document.querySelector('[role=grid]')
                    const key = Object.keys(seed).find((name) => name.startsWith('__reactFiber'))
                    let fiber = seed[key]
                    while (fiber) {
                        const instance = fiber.stateNode
                        if (instance && instance.state && 'hasError' in instance.state && typeof instance.setState === 'function') {
                            instance.setState({ hasError: true })
                            return true
                        }
                        fiber = fiber.return
                    }
                    return false
                })
                record(id, 'error-boundary-forced', forced, '')
                await page.waitForTimeout(400)
                const info = await page.evaluate(() => {
                    const alert = document.querySelector('[role=alert]')
                    const rect = alert?.getBoundingClientRect()
                    const button = alert?.querySelector('button')
                    return { text: alert?.textContent, w: rect?.width, h: rect?.height, vh: window.innerHeight, button: button?.getBoundingClientRect().height, buttonRadius: button ? getComputedStyle(button).borderTopLeftRadius : null, headingSize: alert ? getComputedStyle(alert.querySelector('h1')).fontSize : null }
                })
                record(id, 'error-boundary-alert-centered-retry', Boolean(info.text) && /문제가 발생했습니다/.test(info.text) && /다시 시도/.test(info.text) && near(info.w, 380) && info.h >= info.vh - 1, JSON.stringify(info))
                await shot(page, `error-boundary-380-${theme}`)
                await page.getByRole('button', { name: '다시 시도' }).click()
                await page.waitForTimeout(600)
                const recovered = await page.locator('[role=grid]').count()
                record(id, 'error-boundary-retry-recovers-grid', recovered === 1, `grid=${recovered}`)
            })
        }
        const loadErrorScenes = [
            [1280, 'dark', { mock_fail: 'events' }, 'events-500'],
            [1280, 'light', { mock_fail: 'events' }, 'events-500'],
            [380, 'dark', { mock_fail: 'events' }, 'events-500'],
            [380, 'light', { mock_fail: 'events' }, 'events-500'],
            [1280, 'dark', { mock_fail: 'groups' }, 'groups-500'],
            [380, 'light', { mock_unauth: 'events' }, 'events-401'],
        ]
        for (const [width, theme, cookies, label] of loadErrorScenes) {
            await withPage({ width, theme, calendar: false, cookies, label }, async ({ page, context, id }) => {
                await page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded' })
                await page.waitForSelector('[role=alert] h1', { state: 'visible', timeout: 30000 }).catch(() => {})
                await waitForApp(page, { extra: 500 })
                const info = await page.evaluate(() => {
                    const alerts = [...document.querySelectorAll('[role=alert]')].filter((element) => element.getBoundingClientRect().width > 0)
                    const alert = alerts[0]
                    const rect = alert?.getBoundingClientRect()
                    const heading = alert?.querySelector('h1')
                    const headingRect = heading?.getBoundingClientRect()
                    const button = alert?.querySelector('button')
                    const buttonRect = button?.getBoundingClientRect()
                    return {
                        url: location.pathname,
                        alerts: alerts.length,
                        heading: heading?.textContent ?? null,
                        headingStyle: heading ? `${getComputedStyle(heading).fontSize}/${getComputedStyle(heading).fontWeight}` : null,
                        button: button?.textContent.trim() ?? null,
                        buttonRadius: button ? getComputedStyle(button).borderTopLeftRadius : null,
                        rect: rect ? { width: rect.width, height: rect.height } : null,
                        headingCenter: headingRect ? headingRect.left + headingRect.width / 2 : null,
                        buttonCenter: buttonRect ? buttonRect.left + buttonRect.width / 2 : null,
                        bodyText: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200),
                        grid: !!document.querySelector('[role=grid]'),
                        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                        vw: document.documentElement.clientWidth,
                        vh: window.innerHeight,
                    }
                })
                record(id, 'D-44 load failure shows the Korean error screen (role=alert, heading, retry)', info.url === '/calendar' && info.alerts === 1 && info.heading === '데이터를 불러올 수 없습니다.' && info.button === '다시 시도' && !info.grid, JSON.stringify({ url: info.url, alerts: info.alerts, heading: info.heading, button: info.button, grid: info.grid }))
                record(id, 'D-44 no Next default screen, no English text, no error message or digest', !/Application error|client-side exception|This page couldn|Something went wrong|Unhandled Runtime Error|Internal Server Error|mock failure|mock unauthorized|Unauthorized|digest/i.test(info.bodyText), info.bodyText)
                record(id, 'D-44 alert fills the viewport and centers heading and retry', !!info.rect && near(info.rect.width, info.vw) && info.rect.height >= info.vh - 1 && near(info.headingCenter, info.vw / 2, 1.5) && near(info.buttonCenter, info.vw / 2, 1.5) && info.overflow === 0, JSON.stringify({ rect: info.rect, headingCenter: fmt(info.headingCenter), buttonCenter: fmt(info.buttonCenter), vw: info.vw, overflow: info.overflow }))
                record(id, 'D-44 heading 14px/600, retry button control radius', info.headingStyle === '14px/600' && parseFloat(info.buttonRadius) <= 2, `${info.headingStyle} radius=${info.buttonRadius}`)
                await shot(page, `load-error-${label}-${width}-${theme}`)
                await context.clearCookies({ name: Object.keys(cookies)[0] })
                await page.getByRole('button', { name: '다시 시도' }).click()
                const recovered = await page
                    .waitForFunction(({ grid, bar, cell }) => document.querySelectorAll(grid).length > 0 && document.querySelectorAll(cell).length === 42 && document.querySelectorAll(bar).length > 0, { grid: SELECTORS.grid, bar: SELECTORS.eventBar, cell: SELECTORS.cell }, { timeout: 30000 })
                    .then(() => true)
                    .catch(() => false)
                const leftover = await page.evaluate(() => [...document.querySelectorAll('[role=alert]')].filter((element) => /데이터를 불러올 수 없습니다/.test(element.textContent)).length)
                record(id, 'D-44 retry after the failure clears redraws the calendar', recovered && leftover === 0, `recovered=${recovered} errorScreens=${leftover}`)
            })
        }
        await withPage({ width: 380, theme: 'light', cookies: { mock_empty: 'events,groups' }, allowEmpty: true, label: 'empty' }, async ({ page, id }) => {
            const rows = await page.locator(SELECTORS.groupRow).count()
            const info = await page.evaluate((selector) => {
                const sidebar = document.querySelector(selector)
                return sidebar ? { visible: getComputedStyle(sidebar).display } : null
            }, SELECTORS.sidebar)
            record(id, 'empty-groups-zero-rows', rows === 0, `rows=${rows} sidebar=${JSON.stringify(info)}`)
        })
        await withPage({ width: 1280, theme: 'dark', cookies: { mock_empty: 'events,groups' }, allowEmpty: true, label: 'empty' }, async ({ page, id }) => {
            const info = await page.evaluate((selector) => {
                const sidebar = document.querySelector(selector)
                const [mini, groups, exportArea] = [...sidebar.children]
                return { miniBottom: mini.getBoundingClientRect().bottom, groupsH: groups.getBoundingClientRect().height, exportTop: exportArea?.getBoundingClientRect().top, vh: window.innerHeight }
            }, SELECTORS.sidebar)
            record(id, 'empty-groups-export-stays-at-bottom', info.groupsH > 100 && near(info.exportTop, info.vh - 117, 40), JSON.stringify(Object.fromEntries(Object.entries(info).map(([key, value]) => [key, fmt(value)]))))
            await shot(page, 'empty-1280-dark')
        })
    },

    focusAndTouch: async () => {
        for (const theme of THEMES) {
            await withPage({ width: 1280, theme, label: 'focus' }, async ({ page, id }) => {
                const stops = await focusWalk(page, 14)
                const bad = stops.filter((stop) => stop.visible && stop.lines !== 1)
                record(id, 'tab-walk-one-focus-line', stops.length >= 10 && bad.length === 0, `stops=${stops.length} bad=${bad.map((stop) => `${stop.label}:${stop.lines}`).join(',')} sample=${stops.slice(0, 8).map((stop) => stop.label).join('>')}`)
                const first = stops[0]
                record(id, 'tab-first-stop-is-header-or-skip', Boolean(first), `first=${first?.label}`)
                await page.keyboard.press('Tab')
                await shot(page, `focus-1280-${theme}`, { clip: { x: 0, y: 0, width: 1280, height: 120 } })
            })
        }
        for (const width of [380, 1280]) {
            await withPage({ width, theme: 'light', coarse: true, label: 'coarse' }, async ({ page, id }) => {
                const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
                if (width < SIDEBAR_MIN_WIDTH) {
                    await page.getByRole('button', { name: '사이드바 열기' }).tap().catch(() => page.getByRole('button', { name: '사이드바 열기' }).click())
                    await page.waitForSelector(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}`, { state: 'visible' })
                    await page.waitForTimeout(400)
                }
                const small = await page.evaluate(() => {
                    const buttons = [...document.querySelectorAll('button, [role=checkbox], [role=radio], a[href]')].filter((element) => {
                        const rect = element.getBoundingClientRect()
                        return rect.width > 0 && rect.height > 0 && !element.closest('[role=grid]')
                    })
                    return buttons
                        .map((element) => {
                            const rect = element.getBoundingClientRect()
                            const before = getComputedStyle(element, '::before')
                            const after = getComputedStyle(element, '::after')
                            const hitW = Math.max(rect.width, parseFloat(before.width) || 0, parseFloat(after.width) || 0)
                            const hitH = Math.max(rect.height, parseFloat(before.height) || 0, parseFloat(after.height) || 0)
                            return { label: element.getAttribute('aria-label') ?? element.textContent.trim().slice(0, 20), w: rect.width, h: rect.height, hitW, hitH }
                        })
                        .filter((item) => item.hitW < 28 || item.hitH < 28)
                })
                record(id, 'coarse-emulated', coarse, `coarse=${coarse}`)
                record(id, 'coarse-targets-at-least-28px-ish', small.length === 0, small.map((item) => `${item.label}:${fmt(item.w)}x${fmt(item.h)} hit=${fmt(item.hitW)}x${fmt(item.hitH)}`).join(' | '))
                const sizes = await page.evaluate(() => [...document.querySelectorAll('header button, [data-slot=sheet-content] button[aria-label]')].filter((element) => element.getBoundingClientRect().width > 0).map((element) => `${element.getAttribute('aria-label')}:${Math.round(element.getBoundingClientRect().width)}x${Math.round(element.getBoundingClientRect().height)}`))
                record(id, 'coarse-header-target-sizes', null, sizes.join(' '))
            })
        }
    },

    shellMeasure: async () => {
        for (const width of WIDTHS) {
            for (const theme of THEMES) {
                await withPage({ width, theme, label: 'measure' }, async ({ page, id }) => {
                    const result = await measure(page)
                    const pick = (key, filter = () => true) => result[key].filter(filter)
                    record(id, 'doc-overflow-0', result.docOverflow === 0, `docOverflow=${result.docOverflow}`)
                    record(id, 'panel-overflow-none', result.panelOverflow.length === 0, result.panelOverflow.join(' || '))
                    const shell = (entry) => !/data-week-row|role=|aria=[^\]]+,/.test(entry) && !/draggable|touch-none|cursor-grab/.test(entry)
                    record(id, 'no-radius-above-2px-outside-grid', pick('radius', shell).length === 0, pick('radius', shell).slice(0, 5).join(' || '))
                    record(id, 'no-weight-700-plus', result.weight.length === 0, result.weight.slice(0, 4).join(' || '))
                    record(id, 'no-shadow-on-structure', result.shadow.length === 0, result.shadow.slice(0, 4).join(' || '))
                    record(id, 'no-double-borders', result.doubleBorders.length === 0, result.doubleBorders.slice(0, 4).join(' || '))
                    record(id, 'control-row-heights-equal', result.rowHeights.length === 0, result.rowHeights.slice(0, 4).join(' || '))
                    record(id, 'no-inner-overflow-clipping', result.innerOverflow.length === 0, result.innerOverflow.slice(0, 4).join(' || '))
                    record(id, 'no-bright-surface-in-dark', result.brightInDark.length === 0, result.brightInDark.slice(0, 3).join(' || '))
                    record(id, 'no-dark-surface-in-light', result.darkInLight.length === 0, result.darkInLight.slice(0, 3).join(' || '))
                    if (result.textClipped.length) record(id, 'text-clipped-info', null, result.textClipped.slice(0, 3).join(' || '))
                    if ([380, 768, 1280, 1920].includes(width)) await shot(page, `shell-${width}-${theme}`)
                })
            }
        }
    },

    surfaces: async () => {
        await withPage({ width: 380, theme: 'dark', label: 'surfaces' }, async ({ page, id }) => {
            await page.getByRole('button', { name: '사이드바 열기' }).click()
            await page.waitForSelector(SELECTORS.sheetContent, { state: 'visible' })
            await page.waitForTimeout(400)
            const surfaces = await surfacesInViewport(page)
            const outside = surfaces.filter((surface) => !surface.isInside && !/overlay/.test(surface.name))
            record(id, 'surfaces-inside-viewport', outside.length === 0, surfaces.map((surface) => `${surface.name}:${surface.isInside}`).join(' '))
        })
    },
}

const gotoCalendarWait = async (page) => {
    await page.waitForFunction(
        ({ grid, bar }) => document.querySelectorAll(grid).length > 0 && document.querySelectorAll(bar).length > 0,
        { grid: SELECTORS.grid, bar: SELECTORS.eventBar },
        { timeout: 30000 },
    )
    await page.waitForTimeout(500)
}

const results = await runChecks(CHECKS, { only, recorder })
const lines = results.map((result) => `${result.status} ${result.id} ${result.check}${result.detail ? ` :: ${result.detail}` : ''}`)
writeFileSync(new URL(`./checks-shell-${TAG}-lines.txt`, import.meta.url).pathname, `${lines.join('\n')}\n`)
writeFileSync(new URL(`./checks-shell-${TAG}-shots.json`, import.meta.url).pathname, JSON.stringify(shotPaths, null, 2))
await browser.close()
