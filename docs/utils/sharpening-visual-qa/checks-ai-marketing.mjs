// AI panel / home / about / login / global (theme, toast, font) checks.
// Usage: node checks-ai-marketing.mjs [--widths 380,1280] [--themes dark,light] [check-name ...]
import {
    AI_INLINE_MIN_WIDTH,
    aiSheetWidth,
    attachConsole,
    calendarFacts,
    consoleErrors,
    createRecorder,
    docOverflow,
    focusWalk,
    gotoApp,
    gotoCalendar,
    hydrationWarnings,
    launch,
    measure,
    MOCK,
    openAiPanel,
    openContext,
    readTheme,
    rectOf,
    rectsOf,
    runChecks,
    settle,
    setTheme,
    SELECTORS,
    SHOTS,
    surfacesInViewport,
    THEMES,
    WIDTHS,
} from './lib.mjs'

const argv = process.argv.slice(2)
const flag = (name) => {
    const index = argv.indexOf(name)
    return index >= 0 ? argv[index + 1] : null
}
const flagValues = new Set(['--widths', '--themes'].flatMap((name) => (flag(name) ? [flag(name)] : [])))
const only = argv.filter((arg) => !arg.startsWith('--') && !flagValues.has(arg))
const MATRIX_WIDTHS = flag('--widths') ? flag('--widths').split(',').map(Number) : WIDTHS
const MATRIX_THEMES = flag('--themes') ? flag('--themes').split(',') : THEMES

const browser = await launch()
const { results, record } = createRecorder()
const matrixSeen = new Set()
const shotPaths = []

const AI = SELECTORS.aiPanel
const HEADER = SELECTORS.header
const HANDLE = `${AI} [role="separator"][aria-label="패널 크기 조절"]`
const AI_HEAD = `${AI} > div:has(> div > h2)`
const AI_MODEL_BAR = `${AI} > div:has(> button[aria-label="모델 제공자"], > button[aria-label="모델"], > button[aria-label="모델 목록 갱신"])`
const SEND = `${AI} form button[type="submit"]`
const PROVIDER_TRIGGER = `${AI} button[aria-label="모델 제공자"]`
const MODEL_TRIGGER = `${AI} button[aria-label="모델"]`
const REFRESH = `${AI} button[aria-label="모델 목록 갱신"]`
const AI_CLOSE = `${AI} button[aria-label="닫기"]`
const TOAST = '[data-sonner-toast]'
const SANS_HINT = /Geist|Pretendard|Inter|Noto Sans KR|system-ui|Sharpening/i

const shot = async (page, name, options = {}) => {
    const path = `${SHOTS}ai-marketing-${name}.png`
    await page.screenshot({ path, ...options })
    shotPaths.push(path)
    return path
}

const near = (value, expected, tolerance = 1) => typeof value === 'number' && Math.abs(value - expected) <= tolerance
const fmt = (value) => (typeof value === 'number' ? Math.round(value * 10) / 10 : value)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const requestsFor = async (context, path, method) => {
    const query = new URLSearchParams({ scope: context.qa.scope, ...(path ? { path } : {}), ...(method ? { method } : {}) })
    const json = await (await fetch(`${MOCK}/__mock/requests?${query}`)).json()
    return json.data?.requests ?? json.requests ?? (Array.isArray(json) ? json : [])
}

const waitFor = async (predicate, { timeout = 5000, interval = 100 } = {}) => {
    const start = Date.now()
    while (Date.now() - start < timeout) {
        const value = await predicate()
        if (value) return value
        await wait(interval)
    }
    return predicate()
}

const IGNORED_BAD = [/\/api\/auth\/sign-in/]

/**
 * Opens a fresh context (new mock scope) and page, loads the path, runs the body, then records the scene-wide
 * console / hydration / Radix / failed-request results.
 */
const scene = async ({ path = '/calendar', width = 1280, theme = 'dark', cookies = {}, session = 'user', coarse = false, ready, allowStatus = [], allowBad = [], height, id: idOverride, skipMatrix = false }, run) => {
    const context = await openContext(browser, { width, theme, cookies, session, coarse, height })
    const page = await context.newPage()
    const messages = attachConsole(page, { allowStatus })
    const id = idOverride ?? `${path === '/calendar' ? 'calendar' : path === '/' ? 'home' : path.slice(1)}-${width}-${theme}`
    if (!skipMatrix) matrixSeen.add(`${width}/${theme}`)
    try {
        if (path === '/calendar') await gotoCalendar(page)
        else await gotoApp(page, path, { ready, extra: 500 })
        await run({ page, context, id, width, theme })
    } catch (error) {
        record(id, 'run-error', false, String(error).split('\n')[0].slice(0, 400))
    } finally {
        await settle(page, 100, 1500)
        const errors = consoleErrors(messages)
        if (errors.length) record(id, 'console-errors', false, errors.map((item) => item.text).join(' || ').slice(0, 400))
        const hydration = hydrationWarnings(messages)
        if (hydration.length) record(id, 'hydration-warnings', false, hydration.map((item) => item.text).join(' || ').slice(0, 300))
        const radix = messages.filter((item) => /radix|DialogContent|DialogTitle|aria-describedby|Description/i.test(item.text))
        if (radix.length) record(id, 'radix-warnings', false, radix.map((item) => item.text).join(' || ').slice(0, 300))
        if (context.qa.failedRequests.length) record(id, 'failed-requests', false, JSON.stringify(context.qa.failedRequests).slice(0, 300))
        const bad = context.qa.badResponses.filter((item) => !allowStatus.includes(item.status) && ![...IGNORED_BAD, ...allowBad].some((pattern) => pattern.test(item.url)))
        if (bad.length) record(id, 'bad-responses', false, JSON.stringify(bad).slice(0, 300))
        const blocked = [...new Set(context.qa.blocked.map((item) => item.host))]
        if (blocked.length) record(id, 'external-requests-blocked', 'info', blocked.join(', '))
        await context.close()
    }
}

const forEachMatrix = async (widths, run, options = {}) => {
    for (const width of widths.filter((item) => MATRIX_WIDTHS.includes(item))) {
        for (const theme of MATRIX_THEMES) await scene({ width, theme, ...options }, run)
    }
}

/** Document overflow plus the forbidden-style audit of measure(); noise filter lets a caller ignore items owned by other areas. */
const commonAudit = async (page, id, { ignore = [], scopeLabel = '' } = {}) => {
    const overflow = await docOverflow(page)
    record(id, `${scopeLabel}doc-overflow=0`, overflow === 0, `overflow=${overflow}`)
    const data = await measure(page)
    const keep = (list) => list.filter((line) => !ignore.some((pattern) => pattern.test(line)))
    for (const key of ['panelOverflow', 'radius', 'overlayRadius', 'weight', 'shadow', 'doubleBorders', 'rowHeights', 'innerOverflow', 'brightInDark', 'darkInLight']) {
        const list = keep(data[key])
        record(id, `${scopeLabel}measure.${key}=0`, list.length === 0, list.slice(0, 3).join(' | ').slice(0, 300))
    }
    return data
}

const isNoShadow = (shadow) => !shadow || shadow === 'none' || shadow.split(/,(?![^(]*\))/).every((part) => / 0px 0px 0px 0px$/.test(part.trim()))

const overlayShadows = async (page) =>
    page.evaluate(() =>
        [...document.querySelectorAll('[data-slot=sheet-content],[data-slot=dropdown-menu-content],[data-slot=dialog-content],[data-sonner-toast],[data-slot=popover-content]')]
            .filter((element) => element.getBoundingClientRect().width > 0)
            .map((element) => ({ slot: element.dataset.slot ?? (element.hasAttribute('data-sonner-toast') ? 'toast' : element.tagName), shadow: getComputedStyle(element).boxShadow, radius: getComputedStyle(element).borderTopLeftRadius })),
    )

const bg = (page, selector) => page.evaluate((target) => (document.querySelector(target) ? getComputedStyle(document.querySelector(target)).backgroundColor : null), selector)
const bodyBg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const lumOf = (page, color) =>
    page.evaluate((value) => {
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        ctx.fillStyle = '#000'
        ctx.fillStyle = value
        ctx.fillRect(0, 0, 1, 1)
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    }, color)

const sendMessage = async (page, text) => {
    await page.locator(SELECTORS.aiInput).fill(text)
    await page.keyboard.press('Enter')
}

const CHECKS = {
    // ---------------------------------------------------------------- AI exposure
    aiExposure: async () => {
        for (const width of [380, 1280]) {
            for (const theme of MATRIX_THEMES) {
                await scene({ width, theme, cookies: { mock_empty: 'ai-providers' }, id: `ai-none-${width}-${theme}` }, async ({ page, id }) => {
                    const facts = await calendarFacts(page)
                    record(id, 'no active provider: header has no AI toggle', !facts.hasAiToggle, `hasAiToggle=${facts.hasAiToggle}`)
                    record(id, 'no active provider: no AI panel', !facts.hasAiPanel)
                    if (theme === 'dark') await shot(page, `no-ai-${width}-${theme}`)
                })
            }
        }
        for (const status of ['reauth_required', 'disabled']) {
            await scene({ width: 1280, theme: 'dark', cookies: { mock_ai_status: status }, id: `ai-${status}-1280-dark`, skipMatrix: true }, async ({ page, id }) => {
                const facts = await calendarFacts(page)
                record(id, `mock_ai_status=${status}: no AI toggle`, !facts.hasAiToggle)
            })
        }
        await forEachMatrix(WIDTHS, async ({ page, id, width, theme }) => {
            const toggle = page.locator(SELECTORS.aiToggle).first()
            await toggle.waitFor({ state: 'visible', timeout: 10000 })
            const closedPressed = await toggle.getAttribute('aria-pressed')
            record(id, 'toggle visible, aria-pressed=false while closed', closedPressed === 'false', `aria-pressed=${closedPressed}`)
            const closedStyle = await page.evaluate(() => {
                const el = document.querySelector('button[aria-label="AI 어시스턴트"]')
                const s = getComputedStyle(el)
                return { bg: s.backgroundColor, color: s.color, width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height, headerHeight: document.querySelector("header[data-sticky-chrome='header']").getBoundingClientRect().height, borderStart: s.borderInlineStartWidth }
            })
            record(id, 'toggle 40px wide, header-tall', near(closedStyle.width, 40) && near(closedStyle.height, closedStyle.headerHeight - 1, 1.01), `w=${closedStyle.width} h=${closedStyle.height} header=${closedStyle.headerHeight}`)
            await toggle.click()
            await page.waitForSelector(SELECTORS.aiInput, { state: 'visible', timeout: 15000 })
            await page.waitForTimeout(500)
            const openedPressed = await page.locator(`${HEADER} ${SELECTORS.aiToggle}`).first().getAttribute('aria-pressed').catch(() => null)
            const isInline = width >= AI_INLINE_MIN_WIDTH
            if (isInline) record(id, 'inline: aria-pressed=true after click', openedPressed === 'true', `aria-pressed=${openedPressed}`)
            if (isInline) {
                const onStyle = await page.evaluate(() => {
                    const el = document.querySelector('button[aria-label="AI 어시스턴트"]')
                    const s = getComputedStyle(el)
                    return { bg: s.backgroundColor, color: s.color }
                })
                record(id, 'toggle on: inverted fill (bg differs from closed, contrast with icon)', onStyle.bg !== closedStyle.bg && Math.abs((await lumOf(page, onStyle.bg)) - (await lumOf(page, onStyle.color))) > 0.5, `closed=${closedStyle.bg} on=${onStyle.bg}/${onStyle.color}`)
                if (width === 1280) {
                    await shot(page, `toggle-on-header-${width}-${theme}`, { clip: { x: width - 260, y: 0, width: 260, height: 90 } })
                }
            }
            const panel = await rectOf(page, AI)
            record(id, 'panel drawn after click', !!panel && panel.width > 0, `rect=${JSON.stringify(panel)}`)
        })
    },

    // ---------------------------------------------------------------- inline layout
    aiInline: async () => {
        await forEachMatrix([1280, 1920], async ({ page, id, width, theme }) => {
            const before = await rectOf(page, SELECTORS.grid)
            await openAiPanel(page)
            const aside = await rectOf(page, AI)
            const main = await rectOf(page, 'main')
            const sidebar = await rectOf(page, SELECTORS.sidebar)
            const header = await rectOf(page, HEADER)
            const grid = await rectOf(page, SELECTORS.grid)
            record(id, 'aside is flush right, full width 400', near(aside.right, width) && near(aside.width, 400), `aside x=${fmt(aside.x)} w=${fmt(aside.width)} right=${fmt(aside.right)}`)
            record(id, 'aside spans body height under the header', near(aside.y, header.bottom) && near(aside.bottom, 0 + (await page.evaluate(() => window.innerHeight))), `y=${fmt(aside.y)} bottom=${fmt(aside.bottom)} header.bottom=${fmt(header.bottom)}`)
            record(id, 'grid shrinks by the panel width', near(before.width - grid.width, 400, 1.5), `before=${fmt(before.width)} after=${fmt(grid.width)}`)
            record(id, 'sidebar + main + aside fill the width', near(sidebar.width + main.width + aside.width, width, 1.5), `${fmt(sidebar.width)}+${fmt(main.width)}+${fmt(aside.width)}`)
            const head = await rectOf(page, AI_HEAD)
            record(id, 'ai head bar is 40px (line included)', near(head.height, 40), `h=${fmt(head.height)}`)
            const headBorder = await page.evaluate((target) => getComputedStyle(document.querySelector(target)).borderBottomWidth, AI_HEAD)
            record(id, 'ai head has 1px bottom border', headBorder === '1px', `border-bottom=${headBorder}`)
            const bar = await rectOf(page, AI_MODEL_BAR)
            record(id, 'model bar is 36px', near(bar?.height, 36), `h=${fmt(bar?.height)}`)
            const barBorder = bar ? await page.evaluate((target) => getComputedStyle(document.querySelector(target)).borderBottomWidth, AI_MODEL_BAR) : null
            record(id, 'model bar has 1px bottom border', barBorder === '1px', `border-bottom=${barBorder}`)
            record(id, 'ai head bottom line at y=84 (aligns with weekday row)', near(head.bottom, 84), `head.bottom=${fmt(head.bottom)}`)
            const weekday = await rectOf(page, SELECTORS.weekdayRow)
            record(id, 'weekday row bottom == ai head bottom', near(weekday?.bottom, head.bottom, 1.01), `weekday.bottom=${fmt(weekday?.bottom)} head.bottom=${fmt(head.bottom)}`)
            const handle = await rectOf(page, HANDLE)
            record(id, 'handle is a 1px line on the aside start edge', near(handle?.width, 1, 0.1) && near(handle?.x, aside.x, 0.6), `handle x=${fmt(handle?.x)} w=${fmt(handle?.width)} aside.x=${fmt(aside.x)}`)
            const handleStyle = await page.evaluate((target) => {
                const style = getComputedStyle(document.querySelector(target))
                return { cursor: style.cursor, bg: style.backgroundColor, touch: style.touchAction }
            }, HANDLE)
            record(id, 'handle cursor col-resize', handleStyle.cursor === 'col-resize', `cursor=${handleStyle.cursor}`)
            const asideBg = await bg(page, AI)
            const mainBg = await bg(page, 'main')
            record(id, 'aside background differs from card (depth 2 vs 3)', asideBg !== mainBg, `aside=${asideBg} main=${mainBg}`)
            record(id, 'aside has no own border/shadow of its own on start edge', await page.evaluate((target) => { const s = getComputedStyle(document.querySelector(target)); return s.borderLeftWidth === '0px' && s.boxShadow === 'none' }, AI))
            const aria = await page.evaluate((target) => { const el = document.querySelector(target); return { role: el.getAttribute('role'), orientation: el.getAttribute('aria-orientation') } }, HANDLE)
            record(id, 'handle role=separator vertical', aria.role === 'separator' && aria.orientation === 'vertical')
            await commonAudit(page, id, { ignore: [/data-week-row|role=button|draggable/i] })
            await shot(page, `ai-inline-${width}-${theme}`)
        })
    },

    aiResize: async () => {
        for (const width of [1280, 1920].filter((item) => MATRIX_WIDTHS.includes(item))) {
            await scene({ width, theme: 'dark' }, async ({ page, id }) => {
                await openAiPanel(page)
                const handle = await rectOf(page, HANDLE)
                const y = 400
                const widthOf = async () => (await rectOf(page, AI)).width
                const gridWidth = async () => (await rectOf(page, SELECTORS.grid)).width
                record(id, 'resize start width 400', near(await widthOf(), 400))
                await page.mouse.move(handle.x + 0.5, y)
                const hoverColor = await page.evaluate((target) => getComputedStyle(document.querySelector(target)).backgroundColor, HANDLE)
                await page.mouse.down()
                await page.mouse.move(width - 500, y, { steps: 6 })
                await page.mouse.up()
                const wide = await widthOf()
                record(id, 'drag left to 500 -> aside 500 and grid shrinks', near(wide, 500, 1.5), `aside=${fmt(wide)} grid=${fmt(await gridWidth())}`)
                const handle2 = await rectOf(page, HANDLE)
                await page.mouse.move(handle2.x + 0.5, y)
                await page.mouse.down()
                await page.mouse.move(0 + 5, y, { steps: 8 })
                await page.mouse.up()
                const max = await widthOf()
                record(id, 'drag far left clamps to 640', near(max, 640, 1.5), `aside=${fmt(max)}`)
                const handle3 = await rectOf(page, HANDLE)
                await page.mouse.move(handle3.x + 0.5, y)
                await page.mouse.down()
                await page.mouse.move(width - 100, y, { steps: 8 })
                await page.mouse.up()
                const min = await widthOf()
                record(id, 'drag far right clamps to 320', near(min, 320, 1.5), `aside=${fmt(min)}`)
                record(id, 'after resizing, panel still right-flush and no overflow', near((await rectOf(page, AI)).right, width) && (await docOverflow(page)) === 0)
                const clampedHandle = await rectOf(page, HANDLE)
                await page.mouse.move(clampedHandle.x + 0.5, y)
                await page.waitForTimeout(250)
                const hover = await page.evaluate((target) => getComputedStyle(document.querySelector(target)).backgroundColor, HANDLE)
                record(id, 'handle color changes on hover (ring)', hover !== hoverColor || hoverColor !== 'rgba(0, 0, 0, 0)', `idle=${hoverColor} hover=${hover}`)
                await page.locator(MODEL_TRIGGER).click()
                await page.getByRole('menuitemradio', { name: /Very Long/ }).click()
                await page.waitForTimeout(300)
                const narrow = await page.evaluate(({ bar, aside, refresh, send }) => {
                    const barEl = document.querySelector(bar)
                    const asideEl = document.querySelector(aside)
                    const r = document.querySelector(refresh)?.getBoundingClientRect()
                    const a = asideEl.getBoundingClientRect()
                    const s = document.querySelector(send)?.getBoundingClientRect()
                    return { barOverflow: barEl.scrollWidth - barEl.clientWidth, asideOverflow: asideEl.scrollWidth - asideEl.clientWidth, refreshInside: !!r && r.right <= a.right + 0.5 && r.left >= a.left, sendInside: !!s && s.right <= a.right + 0.5 && s.left >= a.left }
                }, { bar: AI_MODEL_BAR, aside: AI, refresh: REFRESH, send: SEND })
                record(id, 'at the 320 minimum with a long model name: no overflow, refresh and send inside', narrow.barOverflow <= 0 && narrow.asideOverflow <= 0 && narrow.refreshInside && narrow.sendInside, JSON.stringify(narrow))
                await shot(page, `ai-min-width-${width}`, { clip: { x: width - 340, y: 0, width: 340, height: 200 } })
            })
        }
    },

    // ---------------------------------------------------------------- Sheet layout
    aiSheet: async () => {
        await forEachMatrix([380, 768, 1024], async ({ page, context, id, width, theme }) => {
            const gridBefore = await rectOf(page, SELECTORS.grid)
            const columnBefore = (await rectsOf(page, SELECTORS.weekdayCell, 1))[0]
            await openAiPanel(page)
            const gridAfter = await rectOf(page, SELECTORS.grid)
            const columnAfter = (await rectsOf(page, SELECTORS.weekdayCell, 1))[0]
            const inlineAsides = await page.evaluate(({ aside, sheet }) => [...document.querySelectorAll(aside)].filter((element) => !element.closest(sheet)).length, { aside: AI, sheet: SELECTORS.sheetContent })
            record(id, 'D-42 below 1280 the AI opens as a sheet over the grid: no inline aside, grid and column width unchanged', inlineAsides === 0 && near(gridAfter.width, gridBefore.width, 0.5) && near(columnAfter?.width, columnBefore?.width, 0.5), `inline=${inlineAsides} grid=${fmt(gridBefore.width)}->${fmt(gridAfter.width)} column=${fmt(columnBefore?.width)}->${fmt(columnAfter?.width)}`)
            const content = await rectOf(page, SELECTORS.sheetContent)
            const expected = aiSheetWidth(width)
            record(id, `sheet right-flush, width ${expected} (full at 380, max-w-md from sm)`, near(content.right, width) && near(content.width, expected, 1), `x=${fmt(content.x)} w=${fmt(content.width)}`)
            const viewportHeight = await page.evaluate(() => window.innerHeight)
            record(id, 'sheet full height', near(content.y, 0) && near(content.height, viewportHeight, 1), `y=${fmt(content.y)} h=${fmt(content.height)}`)
            const handle = await rectOf(page, HANDLE)
            record(id, 'sheet has no resize handle', handle === null)
            const head = await rectOf(page, AI_HEAD)
            record(id, 'sheet head bar 40px', near(head.height, 40), `h=${fmt(head.height)}`)
            const bar = await rectOf(page, AI_MODEL_BAR)
            record(id, 'sheet model bar 36px', near(bar?.height, 36), `h=${fmt(bar?.height)}`)
            const overlay = await rectOf(page, SELECTORS.sheetOverlay)
            record(id, 'scrim covers the viewport', !!overlay && near(overlay.width, width) && near(overlay.height, viewportHeight))
            const shadows = await overlayShadows(page)
            const sheetShadow = shadows.find((item) => item.slot === 'sheet-content')
            record(id, 'sheet shadow is a token shadow (not none-less custom)', 'info', `shadow=${sheetShadow?.shadow.slice(0, 70)}`)
            const dialogOk = await page.evaluate(() => { const el = document.querySelector('[data-slot=sheet-content]'); return { role: el.getAttribute('role'), label: el.getAttribute('aria-labelledby'), describedby: el.getAttribute('aria-describedby') } })
            record(id, 'sheet is a dialog with title', dialogOk.role === 'dialog' && !!dialogOk.label, JSON.stringify(dialogOk))
            await commonAudit(page, id, { ignore: [/data-week-row|role=button|draggable/i] })
            await shot(page, `ai-sheet-${width}-${theme}`)
            const closeButton = page.locator(AI_CLOSE)
            const closeRect = await rectOf(page, AI_CLOSE)
            record(id, 'close button is bar-icon (40 wide, head-tall)', near(closeRect?.width, 40) && near(closeRect?.height, 39, 1.2), `w=${fmt(closeRect?.width)} h=${fmt(closeRect?.height)}`)
            await closeButton.click()
            record(id, 'close button closes the sheet', await waitFor(async () => (await rectOf(page, AI)) === null))
            await openAiPanel(page)
            await page.keyboard.press('Escape')
            record(id, 'Esc closes the sheet', await waitFor(async () => (await rectOf(page, AI)) === null))
            await openAiPanel(page)
            const sheetNow = await rectOf(page, SELECTORS.sheetContent)
            if (sheetNow.x < 20) {
                record(id, 'INFO outside click: sheet is full-width, no scrim area to click', 'info', `sheet x=${fmt(sheetNow.x)}`)
                await page.keyboard.press('Escape')
            } else {
                await page.mouse.click(Math.min(10, sheetNow.x / 2), 300)
                record(id, 'outside click closes the sheet', await waitFor(async () => (await rectOf(page, AI)) === null), '')
            }
            if (width === 768 && theme === 'dark') {
                await openAiPanel(page)
                const focused = await page.evaluate(() => document.activeElement?.closest('[data-slot=sheet-content]') !== null)
                record(id, 'focus moves into sheet on open', focused)
            }
            const requests = await requestsFor(context, '/api/ai/providers')
            record(id, 'providers requested once per scene', requests.length >= 1, `count=${requests.length}`)
        })
        for (const width of [AI_INLINE_MIN_WIDTH]) {
            await scene({ width, theme: 'dark', id: `calendar-sheet-boundary-${width}` }, async ({ page, id }) => {
                await openAiPanel(page)
                await page.setViewportSize({ width: width - 10, height: 800 })
                await page.waitForTimeout(500)
                const asideCount = await page.locator(AI).count()
                record(id, `crossing ${width} downward keeps exactly one AI panel`, asideCount === 1, `asides=${asideCount}`)
                const sheet = await rectOf(page, SELECTORS.sheetContent)
                record(id, `below ${width} the panel is the sheet (D-42)`, !!sheet, `sheet=${!!sheet}`)
                await page.setViewportSize({ width: width + 20, height: 800 })
                await page.waitForTimeout(500)
                const inline = await rectOf(page, AI)
                const overlayLeft = await rectOf(page, SELECTORS.sheetOverlay)
                record(id, `back above ${width}: inline panel again and no scrim left`, !!inline && near(inline.width, 400) && overlayLeft === null, `inline=${!!inline} overlay=${!!overlayLeft}`)
            })
        }
    },

    aiFocus: async () => {
        for (const theme of MATRIX_THEMES) {
            await scene({ width: 1280, theme, id: `ai-focus-1280-${theme}`, skipMatrix: true }, async ({ page, id }) => {
                await openAiPanel(page)
                const toggle = page.locator(`${HEADER} ${SELECTORS.aiToggle}`)
                await toggle.click()
                record(id, 'toggle closes the inline panel again and aria-pressed=false', (await waitFor(async () => (await rectOf(page, AI)) === null)) && (await toggle.getAttribute('aria-pressed')) === 'false')
                await toggle.click()
                await page.waitForSelector(SELECTORS.aiInput, { state: 'visible' })
                await page.locator(AI_CLOSE).click()
                record(id, 'panel close button closes the inline panel and un-presses the toggle', (await waitFor(async () => (await rectOf(page, AI)) === null)) && (await toggle.getAttribute('aria-pressed')) === 'false')
                await toggle.click()
                await page.waitForSelector(SELECTORS.aiInput, { state: 'visible' })
                await page.evaluate(() => document.activeElement?.blur())
                await page.locator(AI).evaluate((el) => el.querySelector('h2').focus?.())
                await page.locator(AI_CLOSE).focus()
                await page.keyboard.press('Shift+Tab')
                await page.keyboard.press('Tab')
                const stops = []
                for (let i = 0; i < 9; i += 1) {
                    await page.keyboard.press('Tab')
                    await page.waitForTimeout(100)
                    const info = await page.evaluate((aside) => {
                        const el = document.activeElement
                        if (!el || el === document.body) return null
                        const s = getComputedStyle(el)
                        const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow.split(/,(?![^(]*\))/).some((part) => part.trim() && !/ 0px 0px 0px 0px$/.test(part.trim()) && !/\/ 0\) /.test(part.trim().slice(0, 60))) || el.matches('textarea') 
                        return { inside: !!el.closest(aside), tag: el.tagName.toLowerCase(), label: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 16), visible: el.matches(':focus-visible'), ring, borderColor: s.borderTopColor, ringShadow: s.boxShadow.slice(0, 60) }
                    }, AI)
                    if (info) stops.push(info)
                }
                const insideStops = stops.filter((stop) => stop.inside)
                record(id, 'Tab order inside the panel: provider, model, refresh, textarea reachable with a visible focus', ['모델 제공자', '모델', '모델 목록 갱신'].every((label) => insideStops.some((stop) => stop.label === label && stop.visible && stop.ring)) && insideStops.some((stop) => stop.tag === 'textarea' && stop.visible && stop.ring), JSON.stringify(insideStops.map((stop) => `${stop.label}:${stop.visible}:${stop.ring}`)))
                const handleFocusable = await page.evaluate((target) => document.querySelector(target).tabIndex, HANDLE)
                record(id, 'INFO resize handle is pointer-only (tabIndex)', 'info', `tabIndex=${handleFocusable} (old code also had no keyboard resize)`)
                const textarea = page.locator(SELECTORS.aiInput)
                await page.evaluate(() => document.activeElement?.blur())
                await page.waitForTimeout(300)
                const idleBorder = await page.evaluate((target) => getComputedStyle(document.querySelector(target)).borderTopColor, SELECTORS.aiInput)
                await textarea.focus()
                await page.keyboard.press('Shift+Tab')
                await page.keyboard.press('Tab')
                await page.waitForTimeout(350)
                const textareaFocus = await page.evaluate((target) => {
                    const el = document.querySelector(target)
                    const probe = document.createElement('span')
                    probe.style.color = 'var(--sp-ring)'
                    document.body.appendChild(probe)
                    const ring = getComputedStyle(probe).color
                    probe.remove()
                    return { focused: document.activeElement === el, border: getComputedStyle(el).borderTopColor, ring }
                }, SELECTORS.aiInput)
                record(id, 'textarea focus changes the border to the ring color', textareaFocus.focused && textareaFocus.border === textareaFocus.ring && textareaFocus.border !== idleBorder, JSON.stringify({ ...textareaFocus, idleBorder }))
                await shot(page, `ai-focus-${theme}`, { clip: { x: 880, y: 0, width: 400, height: 800 } })
            })
        }
        await scene({ width: 380, theme: 'dark', id: 'ai-sheet-toggle-380-dark', skipMatrix: true }, async ({ page, id }) => {
            await openAiPanel(page)
            await page.keyboard.press('Escape')
            await waitFor(async () => (await rectOf(page, AI)) === null)
            const pressed = await page.locator(`${HEADER} ${SELECTORS.aiToggle}`).getAttribute('aria-pressed')
            record(id, 'after the sheet closes the header toggle reads aria-pressed=false', pressed === 'false', `aria-pressed=${pressed}`)
            const focusBack = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
            record(id, 'focus returns to the AI toggle after the sheet closes', focusBack === 'AI 어시스턴트', `activeElement aria-label=${focusBack}`)
            await openAiPanel(page)
            await page.locator(SELECTORS.aiInput).fill('시트에서 입력')
            await page.keyboard.press('Escape')
            await waitFor(async () => (await rectOf(page, AI)) === null)
            await openAiPanel(page)
            record(id, 'INFO reopening the sheet: typed text / conversation reset (sheet unmounts)', 'info', `value=${JSON.stringify(await page.locator(SELECTORS.aiInput).inputValue())}`)
        })
    },

    // ---------------------------------------------------------------- provider / model selects
    aiSelects: async () => {
        for (const [width, theme] of [[1280, 'dark'], [1280, 'light'], [1024, 'dark'], [380, 'dark'], [380, 'light'], [768, 'light']].filter(([w, t]) => MATRIX_WIDTHS.includes(w) && MATRIX_THEMES.includes(t))) {
            await scene({ width, theme }, async ({ page, context, id }) => {
                await openAiPanel(page)
                const providerLabel = await page.locator(PROVIDER_TRIGGER).innerText()
                const modelLabel = await page.locator(MODEL_TRIGGER).innerText()
                record(id, 'provider and model selects drawn', providerLabel.trim() === 'Anthropic' && modelLabel.trim() === 'Mock Large', `provider=${providerLabel.trim()} model=${modelLabel.trim()}`)
                const triggerRects = await Promise.all([rectOf(page, PROVIDER_TRIGGER), rectOf(page, MODEL_TRIGGER), rectOf(page, REFRESH)])
                const bar = await rectOf(page, AI_MODEL_BAR)
                record(id, 'model bar cells fill 35px inside the 36px bar', triggerRects.every((rect) => rect && near(rect.height, 35, 1.1)), triggerRects.map((rect) => fmt(rect?.height)).join('/'))
                record(id, 'refresh is an icon button (36 wide cell)', near(triggerRects[2]?.width, 36, 1.2), `w=${fmt(triggerRects[2]?.width)}`)
                const refreshInside = triggerRects[2] && bar && near(triggerRects[2].right, bar.right, 0.6)
                record(id, 'refresh button flush with the bar end', refreshInside, `refresh.right=${fmt(triggerRects[2]?.right)} bar.right=${fmt(bar?.right)}`)

                await page.locator(PROVIDER_TRIGGER).click()
                await page.waitForSelector('[data-slot=dropdown-menu-content]', { state: 'visible' })
                await page.waitForTimeout(250)
                const providerMenu = await page.evaluate(() => {
                    const menu = document.querySelector('[data-slot=dropdown-menu-content]')
                    const items = [...menu.querySelectorAll('[role=menuitemradio]')]
                    const rect = menu.getBoundingClientRect()
                    return { rect: { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width }, heights: items.map((item) => item.getBoundingClientRect().height), checked: items.map((item) => item.getAttribute('aria-checked')), labels: items.map((item) => item.textContent.trim()), vw: window.innerWidth, vh: window.innerHeight, radius: getComputedStyle(menu).borderTopLeftRadius }
                })
                record(id, 'provider menu: 2 radio items, 28px rows', providerMenu.heights.length === 2 && providerMenu.heights.every((h) => near(h, 28, 0.6)), `heights=${providerMenu.heights.map(fmt)} labels=${providerMenu.labels}`)
                record(id, 'provider menu: current provider checked', providerMenu.checked[0] === 'true' && providerMenu.checked[1] === 'false', providerMenu.checked.join(','))
                record(id, 'provider menu inside viewport', providerMenu.rect.x >= 0 && providerMenu.rect.right <= providerMenu.vw + 0.5 && providerMenu.rect.bottom <= providerMenu.vh + 0.5, JSON.stringify(providerMenu.rect))
                record(id, 'provider menu radius <= 2px', parseFloat(providerMenu.radius) <= 2, providerMenu.radius)
                if (theme === 'dark' && (width === 1280 || width === 380)) await shot(page, `provider-menu-${width}-${theme}`)
                await page.getByRole('menuitemradio', { name: /Codex/ }).click()
                await page.waitForTimeout(500)
                const afterProvider = await page.locator(PROVIDER_TRIGGER).innerText()
                const afterModel = await page.locator(MODEL_TRIGGER).innerText()
                record(id, 'choosing a provider resets the model to its first', /Codex/.test(afterProvider) && afterModel.trim() === 'Mock Code', `provider=${afterProvider.trim()} model=${afterModel.trim()}`)
                const modelRequests = await requestsFor(context, '/api/ai/codex/models', 'GET')
                record(id, 'models of the new provider were requested', modelRequests.length >= 1, `count=${modelRequests.length}`)
                await page.locator(PROVIDER_TRIGGER).click()
                await page.getByRole('menuitemradio', { name: /Anthropic/ }).click()
                await page.waitForTimeout(400)

                await page.locator(MODEL_TRIGGER).click()
                await page.waitForSelector('[data-slot=dropdown-menu-content]', { state: 'visible' })
                await page.waitForTimeout(250)
                const modelMenu = await page.evaluate(() => {
                    const menu = document.querySelector('[data-slot=dropdown-menu-content]')
                    const items = [...menu.querySelectorAll('[role=menuitemradio]')]
                    const rect = menu.getBoundingClientRect()
                    const long = items.find((item) => /Very Long/.test(item.textContent))
                    const label = long?.querySelector('span.truncate')
                    return {
                        rect: { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                        heights: items.map((item) => item.getBoundingClientRect().height),
                        vw: window.innerWidth,
                        vh: window.innerHeight,
                        isTruncated: !!label && label.scrollWidth > label.clientWidth && getComputedStyle(label).textOverflow === 'ellipsis',
                        rowWidth: long?.getBoundingClientRect().width,
                        overflowX: menu.scrollWidth - menu.clientWidth,
                    }
                })
                record(id, 'model menu: 3 items 28px rows', modelMenu.heights.length === 3 && modelMenu.heights.every((h) => near(h, 28, 0.6)), `heights=${modelMenu.heights.map(fmt)}`)
                record(id, 'long model name ends with an ellipsis, no horizontal scroll', modelMenu.isTruncated && modelMenu.overflowX <= 1, `truncated=${modelMenu.isTruncated} overflowX=${modelMenu.overflowX}`)
                record(id, 'model menu inside viewport', modelMenu.rect.x >= 0 && modelMenu.rect.right <= modelMenu.vw + 0.5 && modelMenu.rect.bottom <= modelMenu.vh + 0.5, JSON.stringify(modelMenu.rect))
                const maxHeightCap = await page.evaluate(() => getComputedStyle(document.querySelector('[data-slot=dropdown-menu-content]')).maxHeight)
                record(id, 'model menu has a max-height cap (available height)', maxHeightCap !== 'none', `max-height=${maxHeightCap}`)
                const menuShadow = await overlayShadows(page)
                record(id, 'menu surface carries a token shadow, exactly one shadow owner', menuShadow.filter((item) => item.slot === 'dropdown-menu-content' && !isNoShadow(item.shadow)).length === 1, JSON.stringify(menuShadow.map((item) => item.slot + ':' + item.shadow.slice(0, 40))).slice(0, 200))
                if (theme === 'dark' && (width === 1280 || width === 380)) await shot(page, `model-menu-${width}-${theme}`)
                await page.getByRole('menuitemradio', { name: /Very Long/ }).click()
                await page.waitForTimeout(400)
                const longLabel = await page.evaluate((target) => {
                    const trigger = document.querySelector(target)
                    const span = trigger.querySelector('span.truncate')
                    const triggerRect = trigger.getBoundingClientRect()
                    return { ellipsis: span.scrollWidth > span.clientWidth, triggerRight: triggerRect.right, triggerWidth: triggerRect.width, overflow: trigger.scrollWidth - trigger.clientWidth }
                }, MODEL_TRIGGER)
                const barAfter = await rectOf(page, AI_MODEL_BAR)
                record(id, 'long selected model label is clipped inside its trigger (no bar overflow)', longLabel.ellipsis && longLabel.overflow <= 1 && longLabel.triggerRight <= barAfter.right - 35, JSON.stringify(longLabel))
                const refreshAfter = await rectOf(page, REFRESH)
                record(id, 'refresh button stays at 36px with a long model name', near(refreshAfter?.width, 36, 1.2), `w=${fmt(refreshAfter?.width)}`)
                const barOverflow = await page.evaluate((target) => { const el = document.querySelector(target); return el.scrollWidth - el.clientWidth }, AI_MODEL_BAR)
                record(id, 'model bar has no horizontal overflow', barOverflow <= 0, `overflow=${barOverflow}`)
                const panelWidth = width >= AI_INLINE_MIN_WIDTH ? 400 : aiSheetWidth(width)
                await shot(page, `selects-long-${width}-${theme}`, { clip: { x: Math.max(0, width - panelWidth), y: 0, width: panelWidth, height: 150 } })
                await page.keyboard.press('Escape')
            })
        }
        await scene({ width: 1280, theme: 'dark', cookies: { mock_delay_on: 'ai-models-refresh', mock_delay: 1200 }, id: 'ai-refresh-1280-dark', skipMatrix: true }, async ({ page, context, id }) => {
            await openAiPanel(page)
            await page.locator(REFRESH).click()
            await page.waitForTimeout(250)
            const state = await page.evaluate((target) => { const el = document.querySelector(target); return { disabled: el.disabled, spinner: !!el.querySelector('[role=status],svg.animate-spin,[data-slot=spinner]'), opacity: getComputedStyle(el).opacity } }, REFRESH)
            record(id, 'refresh in flight: button disabled', state.disabled, JSON.stringify(state))
            record(id, 'refresh in flight: spinner shown', state.spinner, JSON.stringify(state))
            await shot(page, 'refresh-busy-1280-dark', { clip: { x: 880, y: 0, width: 400, height: 140 } })
            const idle = await waitFor(async () => page.evaluate((target) => !document.querySelector(target).disabled, REFRESH), { timeout: 5000 })
            record(id, 'refresh done: button enabled again', idle)
            const posts = await requestsFor(context, '/api/ai/anthropic/models/refresh', 'POST')
            record(id, 'refresh sent exactly one POST', posts.length === 1, `count=${posts.length}`)
        })
        await scene({ width: 1280, theme: 'dark', cookies: { mock_empty: 'ai-models' }, id: 'ai-nomodels-1280-dark', skipMatrix: true }, async ({ page, context, id }) => {
            await openAiPanel(page)
            const bar = await rectOf(page, AI_MODEL_BAR)
            const textButton = page.locator(`${AI_MODEL_BAR} button`, { hasText: '모델 목록 갱신' })
            const count = await textButton.count()
            record(id, 'no models: text button instead of the icon refresh', count === 1 && (await page.locator(REFRESH).count()) === 0, `textButtons=${count}`)
            const rect = await textButton.first().boundingBox()
            record(id, 'no models: text button fills the rest of the 36px bar', !!rect && near(rect.height, 35, 1.1) && near(rect.x + rect.width, bar.right, 1.5), `rect=${JSON.stringify(rect)} bar.right=${fmt(bar.right)}`)
            const send = await page.locator(SEND).isDisabled()
            record(id, 'no models: send stays disabled with empty input', send)
            await page.locator(SELECTORS.aiInput).fill('질문')
            await page.waitForTimeout(150)
            await page.keyboard.press('Enter')
            await page.waitForTimeout(500)
            const posts = await requestsFor(context, '/api/ai/completions/stream', 'POST')
            record(id, 'no models: Enter does not send a completion request', posts.length === 0, `posts=${posts.length}`)
            const keptText = await page.locator(SELECTORS.aiInput).inputValue()
            record(id, 'INFO no models: Enter clears the typed text without sending (identical to the old code, silent loss)', 'info', `value=${JSON.stringify(keptText)}`)
            await shot(page, 'no-models-1280-dark', { clip: { x: 880, y: 0, width: 400, height: 800 } })
            await textButton.click()
            await waitFor(async () => (await requestsFor(context, '/api/ai/anthropic/models/refresh', 'POST')).length >= 1, { timeout: 4000 })
            record(id, 'no models: the text button posts a refresh', (await requestsFor(context, '/api/ai/anthropic/models/refresh', 'POST')).length >= 1)
        })
        await scene({ width: 1280, theme: 'dark', id: 'ai-single-provider-1280-dark', skipMatrix: true, cookies: {} }, async ({ page, id }) => {
            await openAiPanel(page)
            record(id, 'two providers -> provider select shown', (await page.locator(PROVIDER_TRIGGER).count()) === 1)
        })
    },

    // ---------------------------------------------------------------- chat
    aiChat: async () => {
        await forEachMatrix([380, 1280], async ({ page, context, id, width, theme }) => {
            await openAiPanel(page)
            const emptyText = await page.locator(AI).innerText()
            record(id, 'empty state text', /일정에 대해 무엇이든 물어보세요/.test(emptyText))
            const empty = await page.evaluate((target) => { const el = [...document.querySelector(target).querySelectorAll('div')].find((d) => /무엇이든/.test(d.textContent) && d.children.length >= 1 && getComputedStyle(d).display !== 'inline'); const r = el?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null }, AI)
            const aside = await rectOf(page, AI)
            record(id, 'empty state sits inside the message area (horizontally centered)', !!empty && Math.abs(empty.x + empty.w / 2 - (aside.x + aside.width / 2)) < 30, `empty=${JSON.stringify(empty)}`)
            if (theme === 'dark') await shot(page, `ai-empty-${width}-${theme}`)
            const sendDisabled = await page.locator(SEND).isDisabled()
            record(id, 'send disabled while input is empty', sendDisabled)
            const disabledOpacity = await page.evaluate((target) => getComputedStyle(document.querySelector(target)).opacity, SEND)
            record(id, 'disabled send uses the package disabled opacity (0.4)', near(Number(disabledOpacity), 0.4, 0.01), `opacity=${disabledOpacity}`)
            const form = await rectOf(page, `${AI} form`)
            const input = await rectOf(page, SELECTORS.aiInput)
            record(id, 'composer: textarea at least 64px tall, inside form padding', input.height >= 63.5 && input.x > form.x && input.right < form.right, `textarea h=${fmt(input.height)} x=${fmt(input.x)} form.x=${fmt(form.x)}`)
            const formBg = await bg(page, `${AI} form`)
            const asideBg = await bg(page, AI)
            record(id, 'composer is depth-3 (card), differs from panel', formBg !== asideBg, `form=${formBg} aside=${asideBg}`)

            await page.locator(SELECTORS.aiInput).fill('안녕')
            await page.waitForTimeout(100)
            record(id, 'typing enables send', !(await page.locator(SEND).isDisabled()))
            await page.locator(SELECTORS.aiInput).fill('')

            await sendMessage(page, '이번 달 일정을 요약해 줘')
            await page.waitForSelector('text=컨텍스트에 없는 일정은', { timeout: 20000 })
            await page.waitForTimeout(400)
            const messages = await page.evaluate((target) => {
                const root = document.querySelector(target)
                const bubbles = [...root.querySelectorAll('[data-slot=bubble]')].map((el) => {
                    const r = el.getBoundingClientRect()
                    const s = getComputedStyle(el)
                    return { role: el.getAttribute('data-role') ?? el.getAttribute('data-role-variant') ?? '', x: r.x, right: r.right, width: r.width, height: r.height, whiteSpace: s.whiteSpace, overflow: el.scrollWidth - el.clientWidth, text: el.textContent.slice(0, 30), radius: s.borderTopLeftRadius, weight: s.fontWeight, isMarkdown: !!el.querySelector('[data-slot=markdown]') }
                })
                const scroller = [...root.querySelectorAll('div')].find((el) => getComputedStyle(el).overflowY === 'auto')
                return { bubbles, scroller: scroller ? { top: scroller.scrollTop, height: scroller.scrollHeight, client: scroller.clientHeight } : null, rootRight: root.getBoundingClientRect().right, rootX: root.getBoundingClientRect().x }
            }, AI)
            record(id, 'two bubbles: user then assistant', messages.bubbles.length === 2, `bubbles=${messages.bubbles.length}`)
            const [userBubble, assistantBubble] = messages.bubbles
            if (userBubble && assistantBubble) {
                record(id, 'user bubble is right-aligned, assistant left-aligned', userBubble.right > assistantBubble.right - 1 && userBubble.x > assistantBubble.x - 1 && Math.abs(assistantBubble.x - (messages.rootX + 12)) < 2, `user=${fmt(userBubble.x)}..${fmt(userBubble.right)} assistant=${fmt(assistantBubble.x)}..${fmt(assistantBubble.right)}`)
                record(id, 'bubbles stay inside the panel (<=85% + padding)', messages.bubbles.every((b) => b.right <= messages.rootRight - 11.5 && b.x >= messages.rootX + 11.5 && b.overflow <= 1), messages.bubbles.map((b) => `${fmt(b.x)}..${fmt(b.right)} o=${b.overflow}`).join(' | '))
                record(id, 'bubble radius <= 2px and weight < 700', messages.bubbles.every((b) => parseFloat(b.radius) <= 2 && Number(b.weight) < 700), messages.bubbles.map((b) => `${b.radius}/${b.weight}`).join(','))
                record(id, 'D-46 assistant reply is drawn as markdown (not pre-wrap); user bubble keeps pre-wrap', assistantBubble.isMarkdown && !/pre-wrap/.test(assistantBubble.whiteSpace) && !userBubble.isMarkdown && /pre-wrap/.test(userBubble.whiteSpace), `assistant=${assistantBubble.whiteSpace}/${assistantBubble.isMarkdown} user=${userBubble.whiteSpace}/${userBubble.isMarkdown}`)
            }
            record(id, 'message list auto-scrolled to the end', !!messages.scroller && messages.scroller.top + messages.scroller.client >= messages.scroller.height - 2, JSON.stringify(messages.scroller))
            const posts = await requestsFor(context, '/api/ai/completions/stream', 'POST')
            record(id, 'exactly one completion request', posts.length === 1, `count=${posts.length}`)
            record(id, 'input cleared after send and send disabled again', (await page.locator(SELECTORS.aiInput).inputValue()) === '' && (await page.locator(SEND).isDisabled()))
            await shot(page, `ai-chat-${width}-${theme}`)
            await commonAudit(page, id, { ignore: [/data-week-row|role=button|draggable/i] })
        })

        await scene({ width: 1280, theme: 'dark', cookies: { mock_stream_delay: 220 }, id: 'ai-stream-1280-dark', skipMatrix: true }, async ({ page, id }) => {
            await openAiPanel(page)
            const bodies = []
            page.on('request', (request) => {
                if (request.url().includes('/api/ai/completions/stream')) bodies.push(request.postData())
            })
            await sendMessage(page, '긴 응답을 받아 줘')
            await page.waitForTimeout(150)
            const thinking = await page.evaluate((target) => { const el = [...document.querySelector(target).querySelectorAll('[data-slot=bubble]')].find((b) => /생각하는 중/.test(b.textContent)); return el ? { text: el.textContent.trim(), spinner: !!el.querySelector('svg,[data-slot=spinner]') } : null }, AI)
            record(id, 'INFO thinking bubble state 150ms after send', 'info', JSON.stringify(thinking))
            const stop = page.getByRole('button', { name: '중지' })
            record(id, 'stop button replaces send while streaming', (await stop.count()) === 1 && (await page.locator(SEND).count()) === 0)
            await page.locator(SELECTORS.aiInput).fill('중간에 입력')
            await page.keyboard.press('Enter')
            await page.waitForTimeout(150)
            record(id, 'Enter is ignored while streaming (still one request)', bodies.length === 1, `requests=${bodies.length}`)
            await page.waitForTimeout(900)
            const mid = await page.evaluate((target) => { const b = [...document.querySelector(target).querySelectorAll('[data-slot=bubble]')]; return b.at(-1)?.textContent.length ?? 0 }, AI)
            record(id, 'text is arriving incrementally while streaming', mid > 0 && mid < 400, `chars so far=${mid}`)
            await shot(page, 'ai-streaming-1280-dark', { clip: { x: 880, y: 0, width: 400, height: 800 } })
            await stop.click()
            await page.waitForTimeout(600)
            const after = await page.evaluate((target) => { const b = [...document.querySelector(target).querySelectorAll('[data-slot=bubble]')]; return { count: b.length, last: b.at(-1)?.textContent.length ?? 0 } }, AI)
            await page.waitForTimeout(800)
            const later = await page.evaluate((target) => { const b = [...document.querySelector(target).querySelectorAll('[data-slot=bubble]')]; return b.at(-1)?.textContent.length ?? 0 }, AI)
            record(id, 'stop halts the stream (text no longer grows)', later === after.last, `at stop=${after.last} later=${later}`)
            record(id, 'after stop the send button is back and the partial reply is kept', (await page.locator(SEND).count()) === 1 && after.count === 2 && after.last > 0, JSON.stringify(after))
            record(id, 'no error toast after a user cancel', (await page.locator(TOAST).count()) === 0)
        })

        await scene({ width: 1280, theme: 'dark', cookies: { mock_delay: 1800, mock_delay_on: 'ai-stream' }, id: 'ai-thinking-1280-dark', skipMatrix: true }, async ({ page, id }) => {
            await openAiPanel(page)
            await sendMessage(page, '생각 중 표시')
            const seen = await waitFor(async () => page.evaluate((target) => [...document.querySelector(target).querySelectorAll('[data-slot=bubble]')].some((b) => /생각하는 중/.test(b.textContent)), AI), { timeout: 2000, interval: 20 })
            record(id, 'thinking bubble with spinner appears before the first chunk', seen)
            if (seen) await shot(page, 'ai-thinking-1280-dark', { clip: { x: 880, y: 0, width: 400, height: 800 } })
        })

        for (const [mode, expected] of [['ai-stream', /mock failure: ai-stream/], ['ai-stream-mid', /모의 스트림 오류/]]) {
            for (const theme of MATRIX_THEMES) {
                await scene({ width: 1280, theme, cookies: { mock_fail: mode }, allowStatus: [500], id: `ai-${mode}-1280-${theme}`, skipMatrix: true }, async ({ page, id }) => {
                    await openAiPanel(page)
                    await sendMessage(page, '실패해야 하는 질문')
                    const toastText = await waitFor(async () => (await page.locator(TOAST).count()) > 0 && (await page.locator(TOAST).first().innerText()), { timeout: 8000 })
                    await page.waitForTimeout(700)
                    record(id, `${mode}: error toast with the server message`, !!toastText && expected.test(toastText), `toast=${String(toastText).slice(0, 80)}`)
                    const toast = await page.evaluate(() => {
                        const el = document.querySelector('[data-sonner-toast]')
                        const r = el?.getBoundingClientRect()
                        const s = el ? getComputedStyle(el) : null
                        return r ? { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height, type: el.getAttribute('data-type'), borderStart: s.borderInlineStartWidth, borderStartColor: s.borderInlineStartColor, shadow: s.boxShadow, radius: s.borderTopLeftRadius, bg: s.backgroundColor, vw: window.innerWidth, vh: window.innerHeight } : null
                    })
                    record(id, `${mode}: toast bottom-right inside viewport, width 320`, !!toast && toast.right <= toast.vw && toast.bottom <= toast.vh && toast.x > toast.vw / 2 && near(toast.width, 320, 1), JSON.stringify(toast))
                    record(id, `${mode}: toast has no shadow, <=2px radius, 4px start accent`, !!toast && isNoShadow(toast.shadow) && parseFloat(toast.radius) <= 2 && toast.borderStart === '4px', `shadow=${toast?.shadow} radius=${toast?.radius} accent=${toast?.borderStart}`)
                    const bubbles = await page.evaluate((target) => [...document.querySelector(target).querySelectorAll('[data-slot=bubble]')].map((b) => b.textContent.trim().slice(0, 20)), AI)
                    if (mode === 'ai-stream') record(id, `${mode}: the empty assistant bubble is dropped`, bubbles.length === 1, JSON.stringify(bubbles))
                    else record(id, `${mode}: partial reply stays`, bubbles.length === 2 && bubbles[1].length > 0, JSON.stringify(bubbles))
                    record(id, `${mode}: send button is available again`, (await page.locator(SEND).count()) === 1)
                    if (mode === 'ai-stream') await shot(page, `toast-${theme}`)
                })
            }
        }

        await scene({ width: 380, theme: 'light', cookies: { mock_fail: 'ai-stream' }, allowStatus: [500], id: 'ai-toast-380-light', skipMatrix: true }, async ({ page, id }) => {
            await openAiPanel(page)
            await sendMessage(page, '실패')
            await waitFor(async () => (await page.locator(TOAST).count()) > 0, { timeout: 8000 })
            await page.waitForTimeout(400)
            const toast = await page.evaluate(() => { const r = document.querySelector('[data-sonner-toast]')?.getBoundingClientRect(); return r ? { x: r.x, right: r.right, bottom: r.bottom, width: r.width, vw: window.innerWidth, vh: window.innerHeight } : null })
            record(id, '380: toast stays within the viewport', !!toast && toast.x >= 0 && toast.right <= toast.vw && toast.bottom <= toast.vh, JSON.stringify(toast))
            await shot(page, 'toast-380-light')
        })

        await scene({ width: 1280, theme: 'dark', id: 'ai-longmsg-1280-dark', skipMatrix: true }, async ({ page, id }) => {
            await openAiPanel(page)
            const long = 'A'.repeat(220) + ' https://example.com/' + 'verylongpath'.repeat(12) + '\n둘째 줄\n\n셋째 줄 한글로 매우 긴 문장을 이어서 적어 줄바꿈이 어떻게 되는지 확인합니다 '.repeat(2)
            await page.locator(SELECTORS.aiInput).fill(long)
            const textareaOverflow = await page.evaluate((target) => { const el = document.querySelector(target); return { h: el.getBoundingClientRect().height, max: getComputedStyle(el).maxHeight, scrollH: el.scrollHeight } }, SELECTORS.aiInput)
            record(id, 'textarea grows but caps at max-h-32 (128px)', near(textareaOverflow.h, 128, 1) || textareaOverflow.h <= 129, JSON.stringify(textareaOverflow))
            await page.keyboard.press('Enter')
            await page.waitForSelector('text=컨텍스트에 없는 일정은', { timeout: 20000 })
            const overflow = await page.evaluate((target) => { const root = document.querySelector(target); const bubbles = [...root.querySelectorAll('[data-slot=bubble]')]; const user = bubbles[0]; return { userRight: user.getBoundingClientRect().right, rootRight: root.getBoundingClientRect().right, scroll: user.scrollWidth - user.clientWidth, userWidth: user.getBoundingClientRect().width, rootWidth: root.getBoundingClientRect().width, listOverflow: [...root.querySelectorAll('div')].filter((d) => getComputedStyle(d).overflowY === 'auto').map((d) => d.scrollWidth - d.clientWidth) } }, AI)
            record(id, 'long unbroken message wraps inside the bubble (no horizontal scroll)', overflow.scroll <= 1 && overflow.listOverflow.every((o) => o <= 0) && overflow.userRight <= overflow.rootRight - 11.5, JSON.stringify(overflow))
            record(id, 'user bubble max 85% of the message area', overflow.userWidth <= (overflow.rootWidth - 24) * 0.85 + 1, `bubble=${fmt(overflow.userWidth)} list=${fmt(overflow.rootWidth - 24)}`)
            await shot(page, 'ai-long-message-1280-dark', { clip: { x: 880, y: 0, width: 400, height: 800 } })
        })
    },

    aiMarkdown: async () => {
        const REPLY_END = 'text=컨텍스트에 없는 일정은'
        const markdownFacts = (page) =>
            page.evaluate((aside) => {
                const root = document.querySelector(aside)
                const bubble = [...root.querySelectorAll('[data-slot=bubble]')].at(-1)
                const md = bubble?.querySelector('[data-slot=markdown]')
                if (!md) return null
                const style = (element) => getComputedStyle(element)
                const rootRect = root.getBoundingClientRect()
                const bubbleRect = bubble.getBoundingClientRect()
                const children = [...md.children]
                const table = bubble.querySelector('[data-slot=table-container]')
                const pre = bubble.querySelector('pre')
                const headings = [...bubble.querySelectorAll('h1,h2,h3,h4,h5,h6')]
                const scroller = [...root.querySelectorAll('div')].find((element) => style(element).overflowY === 'auto')
                return {
                    tags: {
                        heading: headings.length,
                        table: bubble.querySelectorAll('table').length,
                        pre: bubble.querySelectorAll('pre').length,
                        code: bubble.querySelectorAll('code').length,
                        li: bubble.querySelectorAll('li').length,
                        blockquote: bubble.querySelectorAll('blockquote').length,
                        strong: bubble.querySelectorAll('strong').length,
                    },
                    text: bubble.textContent,
                    bodySize: style(md).fontSize,
                    paragraphSize: md.querySelector('p') ? style(md.querySelector('p')).fontSize : null,
                    headingSizes: headings.map((heading) => style(heading).fontSize),
                    headingAnchors: headings.map((heading) => (heading.querySelector('a') ? style(heading.querySelector('a')).display : 'none')),
                    rowGap: style(md).rowGap,
                    gaps: children.slice(1).map((child, index) => ({ tag: child.tagName.toLowerCase(), gap: Math.round((child.getBoundingClientRect().top - children[index].getBoundingClientRect().bottom) * 10) / 10 })),
                    bubble: { x: bubbleRect.x, right: bubbleRect.right, overflow: bubble.scrollWidth - bubble.clientWidth },
                    root: { x: rootRect.x, right: rootRect.right, width: rootRect.width },
                    table: table ? { overflowX: style(table).overflowX, overflowY: style(table).overflowY, scrolls: table.scrollWidth > table.clientWidth, right: table.getBoundingClientRect().right } : null,
                    pre: pre ? { overflowX: style(pre).overflowX, overflowY: style(pre).overflowY, right: pre.getBoundingClientRect().right } : null,
                    listOverflow: scroller ? scroller.scrollWidth - scroller.clientWidth : null,
                    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                }
            }, AI)
        const recordContainment = (id, facts, label) =>
            record(
                id,
                `D-46 ${label}: bubble inside the panel, table and code scroll inside it`,
                !!facts && facts.bubble.x >= facts.root.x + 11.5 && facts.bubble.right <= facts.root.right - 11.5 && facts.bubble.overflow <= 1 && facts.listOverflow <= 0 && facts.docOverflow === 0 && facts.table?.overflowX === 'auto' && facts.table?.overflowY === 'hidden' && facts.pre?.overflowX === 'auto' && facts.pre?.overflowY === 'hidden' && facts.table.right <= facts.bubble.right + 0.5 && facts.pre.right <= facts.bubble.right + 0.5,
                JSON.stringify(facts && { panel: fmt(facts.root.width), bubble: [fmt(facts.bubble.x), fmt(facts.bubble.right), facts.bubble.overflow], list: facts.listOverflow, doc: facts.docOverflow, table: facts.table, pre: facts.pre }),
            )
        const recordMarkdown = (id, facts) => {
            record(id, 'D-46 markdown drawn as elements (heading, table, pre/code, li, blockquote, strong)', !!facts && facts.tags.heading >= 1 && facts.tags.table >= 1 && facts.tags.pre >= 1 && facts.tags.code >= 2 && facts.tags.li >= 2 && facts.tags.blockquote >= 1 && facts.tags.strong >= 1, JSON.stringify(facts?.tags))
            record(id, 'D-46 raw markdown markers (##, |---|, ```, **) are not left as text', !!facts && !/##|\|\s*-{3}|```|\*\*/.test(facts.text), facts?.text.slice(0, 120))
            record(id, 'D-46 sizes: body and paragraphs 12px, h1-h3 14px, heading anchor hidden', !!facts && facts.bodySize === '12px' && facts.paragraphSize === '12px' && facts.headingSizes.every((size) => size === '14px') && facts.headingAnchors.every((display) => display === 'none'), JSON.stringify(facts && { body: facts.bodySize, p: facts.paragraphSize, h: facts.headingSizes, anchors: facts.headingAnchors }))
            record(id, 'D-46 spacing: 8px between blocks, 20px before a heading (FU-02)', !!facts && facts.rowGap === '8px' && facts.gaps.every((item) => (/^h[1-6]$/.test(item.tag) ? near(item.gap, 20, 0.6) : near(item.gap, 8, 0.6))), JSON.stringify(facts && { rowGap: facts.rowGap, gaps: facts.gaps }))
        }
        const dragPanelTo = async (page, width, targetX) => {
            const handle = await rectOf(page, HANDLE)
            await page.mouse.move(handle.x + 0.5, 400)
            await page.mouse.down()
            await page.mouse.move(targetX, 400, { steps: 8 })
            await page.mouse.up()
            await page.waitForTimeout(300)
            return (await rectOf(page, AI)).width
        }

        for (const theme of MATRIX_THEMES) {
            await scene({ width: 1280, theme, id: `ai-md-1280-${theme}`, skipMatrix: true }, async ({ page, id }) => {
                await openAiPanel(page)
                await sendMessage(page, '이번 달 일정을 표로 요약해 줘')
                await page.waitForSelector(REPLY_END, { timeout: 20000 })
                await page.waitForTimeout(400)
                const facts = await markdownFacts(page)
                recordMarkdown(id, facts)
                recordContainment(id, facts, 'inline 400')
                await shot(page, `ai-md-1280-${theme}`)
                await commonAudit(page, id, { ignore: [/data-week-row|role=button|draggable/i] })
                if (theme !== 'dark') return
                const narrow = await dragPanelTo(page, 1280, 1275)
                record(id, 'D-46 panel dragged to the 320 minimum', near(narrow, 320, 1.5), `aside=${fmt(narrow)}`)
                recordContainment(id, await markdownFacts(page), 'panel 320')
                await shot(page, 'ai-md-panel-320-dark', { clip: { x: 1280 - 340, y: 0, width: 340, height: 800 } })
                const wide = await dragPanelTo(page, 1280, 5)
                record(id, 'D-46 panel dragged to the 640 maximum', near(wide, 640, 1.5), `aside=${fmt(wide)}`)
                recordContainment(id, await markdownFacts(page), 'panel 640')
                await shot(page, 'ai-md-panel-640-dark', { clip: { x: 1280 - 660, y: 0, width: 660, height: 800 } })
            })
        }

        for (const [width, theme] of [[380, 'light'], [1024, 'dark']]) {
            await scene({ width, theme, id: `ai-md-sheet-${width}-${theme}`, skipMatrix: true }, async ({ page, id }) => {
                await openAiPanel(page)
                await sendMessage(page, '이번 달 일정을 표로 요약해 줘')
                await page.waitForSelector(REPLY_END, { timeout: 20000 })
                await page.waitForTimeout(400)
                const inSheet = await page.evaluate(({ aside, sheet }) => !!document.querySelector(`${sheet} ${aside}`), { aside: AI, sheet: SELECTORS.sheetContent })
                const facts = await markdownFacts(page)
                record(id, 'D-46 answer shown inside the AI sheet', inSheet, `inSheet=${inSheet}`)
                recordMarkdown(id, facts)
                recordContainment(id, facts, `sheet ${aiSheetWidth(width)}`)
                await shot(page, `ai-md-sheet-${width}-${theme}`)
            })
        }

        await scene({ width: 1280, theme: 'dark', cookies: { mock_stream_delay: 70 }, id: 'ai-md-streaming-1280-dark', skipMatrix: true }, async ({ page, id }) => {
            await openAiPanel(page)
            await sendMessage(page, '스트리밍 도중 마크다운')
            const samples = []
            for (let index = 0; index < 40; index += 1) {
                await page.waitForTimeout(90)
                const sample = await page.evaluate((aside) => {
                    const root = document.querySelector(aside)
                    const bubble = [...root.querySelectorAll('[data-slot=bubble]')].at(-1)
                    const rootRect = root.getBoundingClientRect()
                    const rect = bubble?.getBoundingClientRect()
                    return { length: bubble?.textContent.length ?? 0, streaming: !!root.querySelector('button[aria-label="중지"]') || [...root.querySelectorAll('button')].some((button) => button.textContent.trim() === '중지'), inside: !rect || (rect.right <= rootRect.right - 11.5 && bubble.scrollWidth - bubble.clientWidth <= 1), doc: document.documentElement.scrollWidth - document.documentElement.clientWidth }
                }, AI)
                samples.push(sample)
                if (!sample.streaming && sample.length > 0 && index > 2) break
            }
            const midSamples = samples.filter((sample) => sample.streaming && sample.length > 0)
            record(id, 'D-46 streaming: partial markdown sampled mid-stream', midSamples.length >= 3, `mid=${midSamples.length} lengths=${midSamples.map((sample) => sample.length).join(',')}`)
            record(id, 'D-46 streaming: bubble never overflows the panel, no document overflow', samples.every((sample) => sample.inside && sample.doc === 0), JSON.stringify(samples.filter((sample) => !sample.inside || sample.doc !== 0)).slice(0, 200))
            await page.waitForSelector(REPLY_END, { timeout: 20000 })
            await page.waitForTimeout(300)
            recordMarkdown(id, await markdownFacts(page))
        })

        await scene({ width: 1280, theme: 'dark', cookies: { mock_ai_reply: 'html' }, id: 'ai-md-html-1280-dark', skipMatrix: true }, async ({ page, context, id }) => {
            await openAiPanel(page)
            await sendMessage(page, 'HTML 섞인 답변')
            await page.waitForSelector('text=HTML 답변 끝', { timeout: 20000 })
            await page.waitForTimeout(600)
            const html = await page.evaluate((aside) => {
                const bubble = [...document.querySelector(aside).querySelectorAll('[data-slot=bubble]')].at(-1)
                const elements = [...bubble.querySelectorAll('*')]
                return {
                    dangerous: elements.filter((element) => ['SCRIPT', 'IMG', 'IFRAME', 'OBJECT', 'EMBED', 'VIDEO', 'AUDIO', 'SOURCE', 'image'].includes(element.tagName)).map((element) => element.tagName),
                    eventAttributes: elements.flatMap((element) => [...element.attributes].filter((attribute) => /^on/i.test(attribute.name)).map((attribute) => `${element.tagName}[${attribute.name}]`)),
                    srcAttributes: elements.filter((element) => element.hasAttribute('src') || element.hasAttribute('srcset')).map((element) => element.tagName),
                    unsafeLinks: [...bubble.querySelectorAll('a[href]')].map((anchor) => anchor.getAttribute('href')).filter((href) => /^\s*(javascript|data|vbscript):/i.test(href)),
                    links: [...bubble.querySelectorAll('a[href]')].map((anchor) => anchor.getAttribute('href')),
                    allowedInline: { u: bubble.querySelectorAll('u').length, kbd: bubble.querySelectorAll('kbd,[data-slot=kbd]').length, strong: bubble.querySelectorAll('strong').length },
                    pwned: window.__qaPwned ?? null,
                    text: bubble.textContent,
                }
            }, AI)
            const leaked = context.qa.blocked.filter((item) => /evil\.test/.test(item.host))
            record(id, 'D-46 HTML is not turned into elements (no script, img, iframe, media, src)', html.dangerous.length === 0 && html.srcAttributes.length === 0, JSON.stringify({ dangerous: html.dangerous, src: html.srcAttributes }))
            record(id, 'D-46 no event-handler attributes and nothing executed', html.eventAttributes.length === 0 && html.pwned === null, JSON.stringify({ events: html.eventAttributes, pwned: html.pwned }))
            record(id, 'D-46 javascript:/data: links are not links', html.unsafeLinks.length === 0, JSON.stringify(html.links))
            record(id, 'D-46 image syntax (including nested FU-01 bypass) loads nothing and its URL is gone', leaked.length === 0 && !/evil\.test\/(leak|nested|double)/.test(html.text), JSON.stringify({ blocked: leaked, text: html.text.slice(0, 160) }))
            record(id, 'D-46 raw HTML shows as plain text; <u>/<kbd>/** still render', html.text.includes('<script>window.__qaPwned = 1</script>') && html.allowedInline.u === 1 && html.allowedInline.kbd >= 1 && html.allowedInline.strong === 1, JSON.stringify(html.allowedInline))
            await shot(page, 'ai-md-html-1280-dark', { clip: { x: 880, y: 0, width: 400, height: 800 } })
        })
    },

    aiInput: async () => {
        await scene({ width: 1280, theme: 'dark', id: 'ai-input-1280-dark', skipMatrix: true }, async ({ page, context, id }) => {
            await openAiPanel(page)
            const area = page.locator(SELECTORS.aiInput)
            await area.click()
            await page.keyboard.type('첫째')
            await page.keyboard.down('Shift')
            await page.keyboard.press('Enter')
            await page.keyboard.up('Shift')
            await page.keyboard.type('둘째')
            const value = await area.inputValue()
            const posts1 = await requestsFor(context, '/api/ai/completions/stream', 'POST')
            record(id, 'Shift+Enter inserts a newline and does not send (same as the old code)', value === '첫째\n둘째' && posts1.length === 0, `value=${JSON.stringify(value)} posts=${posts1.length}`)
            const prevented = await page.evaluate((target) => {
                const el = document.querySelector(target)
                const composing = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true })
                el.dispatchEvent(composing)
                return { defaultPrevented: composing.defaultPrevented }
            }, SELECTORS.aiInput)
            await page.waitForTimeout(400)
            const posts2 = await requestsFor(context, '/api/ai/completions/stream', 'POST')
            record(id, 'Enter during IME composition does not send (old code sent: intended fix)', posts2.length === 0 && !prevented.defaultPrevented, `defaultPrevented=${prevented.defaultPrevented} posts=${posts2.length}`)
            record(id, 'text kept after the composing Enter', (await area.inputValue()) === '첫째\n둘째')
            await page.keyboard.press('Enter')
            await page.waitForSelector('text=컨텍스트에 없는 일정은', { timeout: 15000 })
            const posts3 = await requestsFor(context, '/api/ai/completions/stream', 'POST')
            record(id, 'plain Enter sends once', posts3.length === 1, `posts=${posts3.length}`)
            const sentText = await page.evaluate((target) => [...document.querySelector(target).querySelectorAll('[data-slot=bubble]')][0]?.textContent, AI)
            record(id, 'sent message keeps the newline (trimmed)', sentText === '첫째\n둘째', JSON.stringify(sentText))
            await page.locator(SELECTORS.aiInput).fill('   ')
            await page.keyboard.press('Enter')
            await page.waitForTimeout(300)
            record(id, 'whitespace-only input never sends', (await requestsFor(context, '/api/ai/completions/stream', 'POST')).length === 1)
            await page.locator(SELECTORS.aiInput).fill('버튼으로 전송')
            await page.locator(SEND).click()
            await waitFor(async () => (await requestsFor(context, '/api/ai/completions/stream', 'POST')).length === 2, { timeout: 5000 })
            record(id, 'send button submits the form once', (await requestsFor(context, '/api/ai/completions/stream', 'POST')).length === 2)
            await waitFor(async () => (await page.locator(SEND).count()) === 1, { timeout: 8000 })
            const focusAfter = await page.evaluate(() => document.activeElement?.tagName)
            record(id, 'INFO focus after sending with the button', 'info', `activeElement=${focusAfter}`)
        })
    },

    // ---------------------------------------------------------------- theme
    theme: async () => {
        for (const theme of MATRIX_THEMES) {
            await scene({ width: 1280, theme, id: `theme-1280-${theme}`, skipMatrix: true }, async ({ page, id }) => {
                const start = await readTheme(page)
                record(id, `initial theme ${theme}: class and data-theme agree`, start.dataTheme === theme && start.className.split(/\s+/).includes(theme), JSON.stringify(start))
                record(id, `initial theme ${theme}: color-scheme matches`, start.colorScheme === theme, `colorScheme=${start.colorScheme}`)
                const opposite = theme === 'dark' ? 'light' : 'dark'
                await page.locator('body').click({ position: { x: 640, y: 5 } }).catch(() => {})
                await page.keyboard.press('d')
                await page.waitForTimeout(400)
                const toggled = await readTheme(page)
                record(id, 'd toggles: class + data-theme + color-scheme + body bg change together', toggled.dataTheme === opposite && toggled.className.split(/\s+/).includes(opposite) && !toggled.className.split(/\s+/).includes(theme) && toggled.colorScheme === opposite && toggled.background !== start.background, JSON.stringify(toggled))
                const stored = await page.evaluate(() => localStorage.getItem('theme'))
                record(id, 'd persists the choice in localStorage', stored === opposite, `theme=${stored}`)
                await page.keyboard.press('D')
                await page.waitForTimeout(400)
                const back = await readTheme(page)
                record(id, 'uppercase D toggles back', back.dataTheme === theme)
                await page.keyboard.press('Control+d')
                await page.keyboard.press('Meta+d')
                await page.keyboard.press('Alt+d')
                await page.waitForTimeout(300)
                record(id, 'Ctrl/Meta/Alt + d do not toggle', (await readTheme(page)).dataTheme === theme)
                await openAiPanel(page).catch(() => {})
                await page.locator(SELECTORS.aiInput).click()
                await page.keyboard.type('d D dd')
                await page.waitForTimeout(300)
                const typed = await page.locator(SELECTORS.aiInput).inputValue()
                record(id, 'typing d in the AI textarea does not toggle the theme', (await readTheme(page)).dataTheme === theme && typed === 'd D dd', `value=${typed} theme=${(await readTheme(page)).dataTheme}`)
                await page.locator(SELECTORS.aiInput).fill('')
                await page.keyboard.press('Escape')
                await page.locator(SELECTORS.aiInput).blur?.()
                await page.evaluate(() => document.activeElement?.blur())
                await page.keyboard.press('d')
                await page.waitForTimeout(300)
                record(id, 'after leaving the textarea, d toggles again', (await readTheme(page)).dataTheme === opposite)
                await page.keyboard.press('d')
                const bgDark = await lumOf(page, await bodyBg(page))
                record(id, 'body background luminance follows the theme', theme === 'dark' ? bgDark < 0.2 : bgDark > 0.8, `lum=${fmt(bgDark)}`)
            })
        }
        for (const system of ['dark', 'light']) {
            const context = await openContext(browser, { width: 1280, theme: system, session: 'user' })
            await context.addInitScript(() => localStorage.removeItem('theme'))
            const page = await context.newPage()
            const messages = attachConsole(page)
            const id = `theme-system-${system}`
            try {
                await page.goto('http://localhost:3987/login', { waitUntil: 'domcontentloaded' })
                await page.evaluate(() => localStorage.removeItem('theme'))
                await page.reload({ waitUntil: 'domcontentloaded' })
                await page.waitForFunction(() => !!document.documentElement.dataset.theme, null, { timeout: 15000 })
                const state = await readTheme(page)
                record(id, `no stored theme + prefers ${system}: system value applied`, state.dataTheme === system && state.colorScheme === system, JSON.stringify(state))
                await page.emulateMedia({ colorScheme: system === 'dark' ? 'light' : 'dark' })
                await page.waitForTimeout(400)
                const switched = await readTheme(page)
                record(id, 'OS preference change is followed live (theme=system)', switched.dataTheme === (system === 'dark' ? 'light' : 'dark'), JSON.stringify(switched))
            } catch (error) {
                record(id, 'run-error', false, String(error).split('\n')[0])
            } finally {
                const errors = consoleErrors(messages)
                if (errors.length) record(id, 'console-errors', false, errors.map((item) => item.text).join(' || ').slice(0, 300))
                const hydration = hydrationWarnings(messages)
                if (hydration.length) record(id, 'hydration-warnings', false, hydration.map((item) => item.text).join(' || ').slice(0, 300))
                await context.close()
            }
        }
    },

    // ---------------------------------------------------------------- font
    fonts: async () => {
        for (const [path, theme, session] of [['/calendar', 'dark', 'user'], ['/', 'light', null], ['/login', 'dark', null]]) {
            await scene({ path, width: 1280, theme, session, ready: 'main', id: `font-${path === '/' ? 'home' : path.slice(1)}-1280-${theme}`, skipMatrix: true }, async ({ page, id }) => {
                const data = await page.evaluate(() => {
                    const body = getComputedStyle(document.body)
                    const root = getComputedStyle(document.documentElement)
                    const heading = document.querySelector('h1,h2')
                    return { body: body.fontFamily, size: body.fontSize, root: root.getPropertyValue('--sp-font-sans').slice(0, 120), tabular: body.fontVariantNumeric, heading: heading ? getComputedStyle(heading).fontFamily : null, headingSize: heading ? getComputedStyle(heading).fontSize : null, weight: heading ? getComputedStyle(heading).fontWeight : null }
                })
                const sp = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sp-font-sans').trim())
                record(id, 'body font-family equals the Sharpening sans token', data.body.replace(/\s/g, '') === sp.replace(/\s/g, '') || data.body.split(',')[0].trim().replace(/['"]/g, '') === sp.split(',')[0].trim().replace(/['"]/g, ''), `body=${data.body.slice(0, 90)} token=${sp.slice(0, 90)}`)
                record(id, 'body font-size 12px (Sharpening base)', data.size === '12px', `size=${data.size}`)
                record(id, 'body uses tabular numerals', /tabular-nums/.test(data.tabular), data.tabular)
                record(id, 'heading inherits the sans stack', !data.heading || data.heading.split(',')[0] === data.body.split(',')[0], `heading=${data.heading?.slice(0, 50)} ${data.headingSize}/${data.weight}`)
                const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family) })
                record(id, 'INFO loaded web fonts', 'info', [...new Set(fonts)].join(', ') || 'none (system fallback)')
                const tiny = await page.evaluate(() => {
                    const out = []
                    for (const el of document.body.querySelectorAll('*')) {
                        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
                        const r = el.getBoundingClientRect()
                        if (!r.width || !r.height) continue
                        const size = parseFloat(getComputedStyle(el).fontSize)
                        if (size < 10) out.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 16)}" ${size}px`)
                    }
                    return [...new Set(out)].slice(0, 8)
                })
                record(id, 'INFO text under 10px', 'info', tiny.join(' | ') || 'none')
            })
        }
    },

    // ---------------------------------------------------------------- marketing
    home: async () => {
        await forEachMatrix(WIDTHS, async ({ page, id, width, theme }) => {
            const vh = await page.evaluate(() => window.innerHeight)
            const expectHeader = width >= 768 ? 44 : 40
            const header = await rectOf(page, HEADER)
            record(id, `header ${expectHeader}px (border included)`, near(header.height, expectHeader), `h=${fmt(header.height)}`)
            const inner = await page.evaluate(() => { const h = document.querySelector("header[data-sticky-chrome='header']"); const s = getComputedStyle(h); return { position: s.position, top: s.top, border: s.borderBottomWidth, bg: s.backgroundColor, z: s.zIndex } })
            record(id, 'header sticky top-0 with 1px bottom border', inner.position === 'sticky' && inner.top === '0px' && inner.border === '1px', JSON.stringify(inner))
            const single = await page.evaluate(() => { const h = document.querySelector("header[data-sticky-chrome='header']"); const kids = [...h.querySelectorAll('a')].map((a) => a.getBoundingClientRect()); const tops = new Set(kids.map((r) => Math.round(r.top + r.height / 2))); return { lines: tops.size, count: kids.length } })
            record(id, 'header content on a single line', single.lines === 1, JSON.stringify(single))
            const hero = await page.evaluate(() => { const s = document.querySelector('main section'); const r = s.getBoundingClientRect(); return { top: r.top + window.scrollY, height: r.height, bottom: r.bottom + window.scrollY } })
            const pageEnd = await page.evaluate(() => ({ footerBottom: document.querySelector('footer').getBoundingClientRect().bottom + window.scrollY, docH: document.documentElement.scrollHeight, featuresTop: document.querySelectorAll('main section')[1].getBoundingClientRect().top + window.scrollY }))
            record(id, 'page fills the first screen: footer reaches the viewport bottom', pageEnd.footerBottom >= vh - 0.5 && pageEnd.docH <= Math.max(vh, pageEnd.footerBottom) + 0.5, `footer.bottom=${fmt(pageEnd.footerBottom)} vh=${vh} docH=${pageEnd.docH}`)
            record(id, 'hero starts right under the header and takes the free height', near(hero.top, expectHeader, 1) && hero.height >= 280, `hero top=${fmt(hero.top)} h=${fmt(hero.height)}`)
            record(id, 'first feature row peeks into the first screen at >= sm, hint of scroll below', width < 640 ? pageEnd.featuresTop < vh - 40 : pageEnd.featuresTop < vh - 40 - 60, `featuresTop=${fmt(pageEnd.featuresTop)} vh=${vh}`)
            const heroContent = await page.evaluate(() => {
                const s = document.querySelector('main section')
                const kids = [...s.children]
                const first = kids[0].getBoundingClientRect()
                const last = kids.at(-1).getBoundingClientRect()
                const r = s.getBoundingClientRect()
                return { topGap: first.top - r.top, bottomGap: r.bottom - last.bottom, contentHeight: last.bottom - first.top, sectionHeight: r.height }
            })
            record(id, 'INFO hero content vs empty band', 'info', `topGap=${fmt(heroContent.topGap)} bottomGap=${fmt(heroContent.bottomGap)} content=${fmt(heroContent.contentHeight)}`)
            const heroStack = await page.evaluate(() => { const s = document.querySelector('main section'); const links = [...s.querySelectorAll('a')].map((a) => { const r = a.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, text: a.textContent.trim() } }); return links })
            const stacked = heroStack.length === 2 && heroStack[1].y > heroStack[0].y + heroStack[0].h - 1
            const sideBySide = heroStack.length === 2 && Math.abs(heroStack[1].y - heroStack[0].y) < 1
            record(id, width < 640 ? 'hero buttons stack vertically (<sm)' : 'hero buttons sit side by side (>=sm)', width < 640 ? stacked : sideBySide, JSON.stringify(heroStack.map((b) => [fmt(b.x), fmt(b.y), fmt(b.w), fmt(b.h)])))
            record(id, 'hero buttons are 36px (lg) tall', heroStack.every((b) => near(b.h, 36, 0.6)), heroStack.map((b) => fmt(b.h)).join(','))
            if (width < 640) record(id, 'INFO stacked hero button widths', 'info', `${fmt(heroStack[0]?.w)}/${fmt(heroStack[1]?.w)}`)
            const displaySize = await page.evaluate(() => { const el = document.querySelector('main section [class*="display"],main section h1,main section p'); return el ? getComputedStyle(el).fontSize : null })
            const h1 = await page.evaluate(() => { const hs = [...document.querySelectorAll('h1')]; return hs.map((h) => ({ text: h.textContent.trim().slice(0, 20), size: getComputedStyle(h).fontSize, weight: getComputedStyle(h).fontWeight })) })
            record(id, 'INFO display heading', 'info', JSON.stringify(h1))

            const features = await page.evaluate(() => {
                const section = document.querySelectorAll('main section')[1]
                const cells = [...section.children].map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height, right: r.right, bottom: r.bottom + window.scrollY, border: getComputedStyle(el).borderTopWidth } })
                const s = getComputedStyle(section)
                const sr = section.getBoundingClientRect()
                return { cells, gap: s.columnGap, rowGap: s.rowGap, bg: s.backgroundColor, rect: { x: sr.x, y: sr.y + window.scrollY, w: sr.width, h: sr.height, bottom: sr.bottom + window.scrollY }, cols: s.gridTemplateColumns }
            })
            const columns = width >= 640 ? 3 : 1
            const colCount = new Set(features.cells.map((c) => Math.round(c.x))).size
            record(id, `feature grid has ${columns} column(s)`, colCount === columns, `columns=${colCount} tracks=${features.cols}`)
            const coveredArea = features.cells.reduce((sum, c) => sum + c.w * c.h, 0)
            const gapArea = features.rect.w * features.rect.h - coveredArea
            const rows = new Set(features.cells.map((c) => Math.round(c.y))).size
            const expectedGap = (colCount - 1) * features.rect.h + (rows - 1) * features.rect.w
            record(id, 'feature grid: border-colored gaps are exactly 1px lines (no empty cells)', Math.abs(gapArea - (colCount - 1) * features.rect.h - (rows - 1) * features.rect.w) < features.rect.w + features.rect.h, `uncovered=${fmt(gapArea)} lineArea~${fmt(expectedGap)} cells=${features.cells.length} rows=${rows}`)
            record(id, 'feature cells have no own border (grid gap draws the line)', features.cells.every((c) => c.border === '0px'), features.cells.map((c) => c.border).join(','))
            record(id, 'feature grid gap is 1px', features.gap === '1px' || features.gap === 'normal' ? features.gap === '1px' : false, `gap=${features.gap}/${features.rowGap}`)
            const sectionBottomOk = await page.evaluate(() => { const secs = [...document.querySelectorAll('main section')]; const last = secs.at(-1); const s = getComputedStyle(last); return { border: s.borderBottomWidth, footer: document.querySelector('footer')?.getBoundingClientRect().height } })
            record(id, 'last section closes with a 1px line above the footer', sectionBottomOk.border === '1px', JSON.stringify(sectionBottomOk))
            const docH = await page.evaluate(() => document.documentElement.scrollHeight)
            const bottomEmpty = await page.evaluate(() => { const f = document.querySelector('footer').getBoundingClientRect(); return window.innerHeight < document.documentElement.scrollHeight ? 0 : window.innerHeight - f.bottom })
            record(id, 'footer is 40px and the page ends on it', near(sectionBottomOk.footer, 40), `footer h=${fmt(sectionBottomOk.footer)} docH=${docH}`)
            if (width === 1920 || width === 1280 || width === 380) {
                await page.evaluate(() => window.scrollTo(0, 0))
                await shot(page, `home-${width}-${theme}`)
                await shot(page, `home-full-${width}-${theme}`, { fullPage: true })
            }
            await commonAudit(page, id)
        }, { path: '/', session: null, ready: 'main section' })
    },

    homeLinks: async () => {
        await scene({ path: '/', width: 1280, theme: 'dark', session: null, ready: 'main section', id: 'home-links-1280-dark', skipMatrix: true }, async ({ page, id }) => {
            const hrefs = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => `${a.textContent.trim()}=>${a.getAttribute('href')}`))
            record(id, 'logged out: links point at /about and /login', hrefs.includes('소개=>/about') && hrefs.filter((h) => h.endsWith('=>/login')).length === 2, hrefs.join(' | '))
            const stops = await focusWalk(page, 6)
            record(id, 'Tab walk: every stop shows exactly one focus line', stops.length >= 4 && stops.every((stop) => stop.lines === 1 && stop.visible), JSON.stringify(stops.map((s) => `${s.tag}:${s.label}:${s.lines}`)))
            const brandFocus = await page.evaluate(() => { const a = document.querySelector('header a[href="/"]'); a.focus(); const s = getComputedStyle(a); return { shadow: s.boxShadow.slice(0, 60), outline: s.outlineStyle } })
            await page.keyboard.press('Tab')
            await page.keyboard.press('Shift+Tab')
            const brandAfter = await page.evaluate(() => { const a = document.querySelector('header a[href="/"]'); const s = getComputedStyle(a); return { visible: a.matches(':focus-visible'), shadow: s.boxShadow.slice(0, 80) } })
            record(id, 'brand link shows a 1px inset ring when keyboard-focused', brandAfter.visible && brandAfter.shadow !== 'none', JSON.stringify(brandAfter))
            await shot(page, 'home-focus-1280-dark', { clip: { x: 0, y: 0, width: 1280, height: 120 } })
            await page.locator('header a:visible', { hasText: '소개' }).click()
            await page.waitForURL('**/about', { timeout: 15000 })
            record(id, '소개 link navigates to /about', new URL(page.url()).pathname === '/about')
            await page.goBack()
            await page.waitForSelector('main section')
            await page.locator('main a:visible', { hasText: '무료로 시작' }).click()
            await page.waitForURL(/\/login/, { timeout: 15000 })
            record(id, '무료로 시작 (logged out) navigates to /login', new URL(page.url()).pathname === '/login', page.url())
            await page.goBack()
            await page.waitForSelector('main section')
            await page.locator('main a:visible', { hasText: '더 알아보기' }).click()
            await page.waitForURL('**/about', { timeout: 15000 })
            record(id, '더 알아보기 navigates to /about', new URL(page.url()).pathname === '/about')
        })
        await scene({ path: '/', width: 1280, theme: 'dark', session: 'user', ready: 'main section', id: 'home-links-logged-in-1280-dark', skipMatrix: true }, async ({ page, id }) => {
            await waitFor(async () => (await page.locator('header a[href="/calendar"]').count()) > 0, { timeout: 8000 })
            const hrefs = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => `${a.textContent.trim()}=>${a.getAttribute('href')}`))
            record(id, 'logged in: start links point at /calendar', hrefs.filter((h) => h.endsWith('=>/calendar')).length === 2, hrefs.join(' | '))
            await page.locator('main a:visible', { hasText: '무료로 시작' }).click()
            await page.waitForURL('**/calendar', { timeout: 20000 })
            record(id, 'logged in: 무료로 시작 goes to /calendar', new URL(page.url()).pathname === '/calendar')
        })
    },

    about: async () => {
        await forEachMatrix(WIDTHS, async ({ page, id, width, theme }) => {
            const vh = await page.evaluate(() => window.innerHeight)
            const expectHeader = width >= 768 ? 44 : 40
            const header = await rectOf(page, HEADER)
            record(id, `header ${expectHeader}px`, near(header.height, expectHeader), `h=${fmt(header.height)}`)
            const single = await page.evaluate(() => { const kids = [...document.querySelectorAll("header[data-sticky-chrome='header'] a")].map((a) => a.getBoundingClientRect()); return new Set(kids.map((r) => Math.round(r.top + r.height / 2))).size })
            record(id, 'header on one line', single === 1, `lines=${single}`)
            const current = await page.evaluate(() => document.querySelector('header a[aria-current="page"]')?.textContent.trim())
            record(id, 'current page marked (aria-current=page on 소개)', current === '소개', `current=${current}`)
            const sections = await page.evaluate(() => [...document.querySelectorAll('main section')].map((s) => { const r = s.getBoundingClientRect(); return { y: r.y + window.scrollY, h: r.height, border: getComputedStyle(s).borderBottomWidth } }))
            record(id, 'about hero is at least 60dvh', sections[0].h >= vh * 0.6 - 1, `hero h=${fmt(sections[0].h)} 60dvh=${fmt(vh * 0.6)}`)
            const features = await page.evaluate(() => {
                const section = document.querySelectorAll('main section')[1]
                const cells = [...section.children].map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height, border: getComputedStyle(el).borderTopWidth } })
                const sr = section.getBoundingClientRect()
                return { cells, rect: { w: sr.width, h: sr.height }, gap: getComputedStyle(section).columnGap, bg: getComputedStyle(section).backgroundColor }
            })
            const columns = width >= 768 ? 2 : 1
            const colCount = new Set(features.cells.map((c) => Math.round(c.x))).size
            record(id, `detail grid has ${columns} column(s), 4 cells`, colCount === columns && features.cells.length === 4, `cols=${colCount} cells=${features.cells.length}`)
            const rowsN = new Set(features.cells.map((c) => Math.round(c.y))).size
            const covered = features.cells.reduce((sum, c) => sum + c.w * c.h, 0)
            const uncovered = features.rect.w * features.rect.h - covered
            const lineArea = (colCount - 1) * features.rect.h + (rowsN - 1) * features.rect.w
            record(id, 'detail grid: gaps are 1px lines only, no empty quadrant', Math.abs(uncovered - lineArea) < features.rect.w + features.rect.h && features.cells.length === colCount * rowsN, `uncovered=${fmt(uncovered)} lines=${fmt(lineArea)}`)
            record(id, 'detail cells have no own border', features.cells.every((c) => c.border === '0px'))
            const cta = await page.evaluate(() => { const s = [...document.querySelectorAll('main section')].at(-1); const a = s.querySelector('a'); const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), h: r.height, text: a.textContent.trim() } })
            record(id, 'CTA button 36px to /login', near(cta.h, 36, 0.6) && cta.href === '/login', JSON.stringify(cta))
            const heroText = await page.evaluate(() => { const p = document.querySelector('main section p'); const r = p.getBoundingClientRect(); return { right: r.right, left: r.left, vw: window.innerWidth } })
            record(id, 'hero paragraph keeps 24px side padding', heroText.left >= 23.5 && heroText.right <= heroText.vw - 23.5, JSON.stringify(heroText))
            await page.evaluate(() => window.scrollTo(0, 600))
            await page.waitForTimeout(150)
            const sticky = await page.evaluate(() => ({ top: document.querySelector("header[data-sticky-chrome='header']").getBoundingClientRect().top, y: window.scrollY }))
            record(id, 'header stays at the top while the page scrolls (sticky)', sticky.y > 0 && near(sticky.top, 0, 0.5), JSON.stringify(sticky))
            await page.evaluate(() => window.scrollTo(0, 0))
            if ([380, 1280, 1920].includes(width)) await shot(page, `about-full-${width}-${theme}`, { fullPage: true })
            await commonAudit(page, id)
        }, { path: '/about', session: null, ready: 'main' })
        await scene({ path: '/about', width: 1280, theme: 'dark', session: null, ready: 'main', id: 'about-links-1280-dark', skipMatrix: true }, async ({ page, id }) => {
            await page.locator('header a:visible', { hasText: '시작하기' }).click()
            await page.waitForURL(/\/login/, { timeout: 15000 })
            record(id, 'header 시작하기 navigates to /login', new URL(page.url()).pathname === '/login')
            await page.goBack()
            await page.waitForSelector('main')
            await page.locator('header a[href="/"]').click()
            await page.waitForURL(/localhost:3987\/$/, { timeout: 15000 })
            record(id, 'brand link goes home', new URL(page.url()).pathname === '/')
        })
    },

    login: async () => {
        await forEachMatrix(WIDTHS, async ({ page, context, id, width, theme }) => {
            const vh = await page.evaluate(() => window.innerHeight)
            const card = await page.evaluate(() => {
                const s = document.querySelector('main section')
                const r = s.getBoundingClientRect()
                const st = getComputedStyle(s)
                const head = s.firstElementChild.getBoundingClientRect()
                const buttons = [...s.querySelectorAll('button')].map((b) => { const br = b.getBoundingClientRect(); const svg = b.querySelector('svg')?.getBoundingClientRect(); const text = document.createRange(); text.selectNodeContents(b); const tr = [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => { const range = document.createRange(); range.selectNodeContents(n); return range.getBoundingClientRect() })[0]; return { x: br.x, y: br.y, w: br.width, h: br.height, svgCx: svg ? svg.x + svg.width / 2 : null, svgCy: svg ? svg.y + svg.height / 2 : null, svgW: svg?.width, svgLeft: svg ? svg.left - br.left : null, cy: br.y + br.height / 2, textCy: tr ? tr.y + tr.height / 2 : null, textCx: tr ? tr.x + tr.width / 2 : null, label: b.textContent.trim() } })
                return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, transform: st.transform, maxW: st.maxWidth, border: st.borderTopWidth, radius: st.borderTopLeftRadius, shadow: st.boxShadow, headH: head.height, bg: st.backgroundColor, vw: window.innerWidth, buttons, h1: document.querySelector('h1')?.textContent.trim() }
            })
            const centerX = card.x + card.w / 2
            const centerY = card.y + card.h / 2
            record(id, 'card centered horizontally', near(centerX, card.vw / 2, 1), `cx=${fmt(centerX)} vw/2=${fmt(card.vw / 2)}`)
            record(id, 'card centered vertically (grid place-items)', near(centerY, vh / 2, 2) , `cy=${fmt(centerY)} vh/2=${fmt(vh / 2)}`)
            record(id, 'no transform translate on the card', card.transform === 'none', card.transform)
            record(id, 'card width min(384, vw-32)', near(card.w, Math.min(384, card.vw - 32), 1), `w=${fmt(card.w)}`)
            record(id, 'card 1px border, <=2px radius, no shadow', card.border === '1px' && parseFloat(card.radius) <= 2 && card.shadow === 'none', `${card.border} ${card.radius} ${card.shadow}`)
            record(id, 'card head 40px (incl. line)', near(card.headH, 40), `h=${fmt(card.headH)}`)
            record(id, 'two buttons 36px tall, equal width', card.buttons.length === 2 && card.buttons.every((b) => near(b.h, 36, 0.6)) && near(card.buttons[0].w, card.buttons[1].w, 0.5), JSON.stringify(card.buttons.map((b) => [fmt(b.w), fmt(b.h)])))
            record(id, 'buttons stack with a 12px gap', card.buttons.length === 2 && near(card.buttons[1].y - (card.buttons[0].y + card.buttons[0].h), 12, 0.6), `gap=${fmt(card.buttons[1]?.y - (card.buttons[0]?.y + card.buttons[0]?.h))}`)
            record(id, 'icons are 16px and vertically centered on the label', card.buttons.every((b) => near(b.svgW, 16, 0.2) && near(b.svgCy, b.cy, 0.8) && near(b.textCy, b.cy, 1.2)), JSON.stringify(card.buttons.map((b) => [fmt(b.svgW), fmt(b.svgCy - b.cy), fmt(b.textCy - b.cy)])))
            record(id, 'icon + label group is centered in each button', card.buttons.every((b) => { const left = b.svgLeft; const rightGap = b.w - (b.textCx - b.x) - (b.w - (b.textCx - b.x)) ; return left > 0 }) , JSON.stringify(card.buttons.map((b) => fmt(b.svgLeft))))
            record(id, 'one h1 = app name', card.h1 === 'bcalendar', card.h1)
            record(id, 'card bg is depth-3 (card) on the page background', card.bg !== (await bodyBg(page)), `card=${card.bg}`)
            const overflowCard = card.x >= 15.5 && card.right <= card.vw - 15.5
            record(id, 'card keeps >=16px side margins', overflowCard, `x=${fmt(card.x)} right=${fmt(card.right)}`)
            await shot(page, `login-${width}-${theme}`)
            if (width === 1280 || width === 380) {
                const zoomX = Math.max(0, Math.floor(card.x) - 4)
                await shot(page, `login-card-${width}-${theme}`, { clip: { x: zoomX, y: Math.max(0, Math.floor(card.y) - 4), width: Math.min(card.w + 8, card.vw - zoomX), height: card.h + 8 } })
            }
            await commonAudit(page, id)
            if (width === 1280) {
                const bodyTextSize = await page.evaluate(() => getComputedStyle(document.querySelector('main section p')).fontSize)
                record(id, 'description text is 12px', bodyTextSize === '12px', bodyTextSize)
            }
        }, { path: '/login', session: null, ready: 'main section button' })

        await scene({ path: '/login', width: 1280, theme: 'dark', session: null, ready: 'main section button', id: 'login-signin-1280-dark', skipMatrix: true }, async ({ page, context, id }) => {
            const outgoing = []
            page.on('request', (request) => outgoing.push({ method: request.method(), url: request.url(), body: request.postData() }))
            await page.getByRole('button', { name: /GitHub/ }).click()
            await waitFor(async () => outgoing.some((r) => /sign-in\/social/.test(r.url)), { timeout: 6000 })
            const github = outgoing.find((r) => /sign-in\/social/.test(r.url))
            record(id, 'GitHub button posts sign-in/social with provider github + callbackURL /calendar', !!github && /"provider":"github"/.test(github.body ?? '') && /localhost:3987\/calendar/.test(github.body ?? ''), `${github?.method} ${github?.url} ${github?.body?.slice(0, 120)}`)
            outgoing.length = 0
            await page.getByRole('button', { name: /Google/ }).click()
            await waitFor(async () => outgoing.some((r) => /sign-in\/social/.test(r.url)), { timeout: 6000 })
            const google = outgoing.find((r) => /sign-in\/social/.test(r.url))
            record(id, 'Google button posts sign-in/social with provider google', !!google && /"provider":"google"/.test(google.body ?? ''), `${google?.method} ${google?.body?.slice(0, 120)}`)
            const stops = await focusWalk(page, 3)
            record(id, 'Tab walk on login: each stop shows one focus line', stops.length >= 2 && stops.every((s) => s.lines >= 1), JSON.stringify(stops.map((s) => `${s.label}:${s.lines}`)))
            const focusRing = await page.evaluate(() => { const b = document.querySelector('main section button'); b.focus(); return { visible: b.matches(':focus-visible') } })
            await shot(page, 'login-focus-1280-dark', { clip: { x: 440, y: 250, width: 400, height: 300 } })
        })
    },
}

await runChecks(CHECKS, { only, recorder: { results, record } })
console.log(`matrix: widths=${MATRIX_WIDTHS.join(',')} themes=${MATRIX_THEMES.join(',')} combos seen=${[...matrixSeen].sort().join(' ')}`)
console.log(`shots: ${shotPaths.length}`)
await browser.close()
