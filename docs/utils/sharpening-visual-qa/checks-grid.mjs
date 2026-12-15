// Grid area checks: month grid, event bars, event menu, event overlays.
// Run: node checks-grid.mjs [check ...] [--widths 380,768,1024,1280,1920] [--themes dark,light] [--tag run]
import { AI_INLINE_MIN_WIDTH, MOCK, SHOTS, attachConsole, collectQa, createRecorder, gotoCalendar, launch, measure, openAiPanel, openContext, runChecks } from './lib.mjs'

const argv = process.argv.slice(2)
const FLAGS = ['--widths', '--themes', '--tag']
const flagValue = (name) => {
    const index = argv.indexOf(`--${name}`)
    return index >= 0 ? argv[index + 1] : undefined
}
const flagArgs = new Set(FLAGS.flatMap((flag) => (argv.includes(flag) ? [argv[argv.indexOf(flag) + 1]] : [])))
const only = argv.filter((arg) => !arg.startsWith('--') && !flagArgs.has(arg))
const WIDTHS = (flagValue('widths') ?? '380,768,1024,1280,1920').split(',').map(Number)
const THEMES = (flagValue('themes') ?? 'dark,light').split(',')
const TAG = flagValue('tag') ?? 'run'

const browser = await launch()
const recorder = createRecorder()
const { record } = recorder

const shotPath = (name) => `${SHOTS}grid-${TAG}-${name}.png`
const combos = (list) => list.filter(([width, theme]) => WIDTHS.includes(width) && THEMES.includes(theme))
const allCombos = () => WIDTHS.flatMap((width) => THEMES.map((theme) => [width, theme]))
const fmt = (rect) => (rect ? `x=${rect.left.toFixed(1)} y=${rect.top.toFixed(1)} w=${rect.width.toFixed(1)} h=${rect.height.toFixed(1)}` : 'none')
const near = (a, b, tolerance = 1) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tolerance
const addDays = (ymd, days) => {
    const [year, month, day] = ymd.split('-').map(Number)
    return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}
const rgbDistance = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : Infinity)
const inViewport = (rect, viewport, margin = 0) =>
    !!rect && rect.left >= margin - 0.6 && rect.top >= margin - 0.6 && rect.right <= viewport.width - margin + 0.6 && rect.bottom <= viewport.height - margin + 0.6

const BAR = '[data-week-row] .pointer-events-auto > [role="button"]'
const GRID = '[role="grid"]'
const DIALOG = '[data-slot=dialog-content]'
const ALERT = '[data-slot=alert-dialog-content]'
const POPOVER = '[data-slot=popover-content]'
const MENU = '[data-slot=context-menu-content]'
const DRAWER = '[data-slot=drawer-content]'

const COLOR_HELPERS = () => {
    if (window.__qaColor) return
    let context2d = null
    const canvas = () => {
        context2d ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        return context2d
    }
    const toRgb = (color, base = 'rgb(0, 0, 0)', alpha = 1) => {
        const ctx = canvas()
        ctx.globalAlpha = 1
        ctx.fillStyle = '#000'
        ctx.fillStyle = base
        ctx.fillRect(0, 0, 1, 1)
        ctx.globalAlpha = alpha
        ctx.fillStyle = '#000'
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        ctx.globalAlpha = 1
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
        return [r, g, b]
    }
    const isTransparent = (color) => {
        const onBlack = toRgb(color, '#000')
        const onWhite = toRgb(color, '#fff')
        return onBlack.every((value) => value === 0) && onWhite.every((value) => value === 255)
    }
    const linear = (value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    }
    const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
    const contrast = (a, b) => {
        const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
        return (high + 0.05) / (low + 0.05)
    }
    const oklab = ([r, g, b]) => {
        const [R, G, B] = [linear(r), linear(g), linear(b)]
        const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
        const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
        const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
        return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
    }
    const deltaE = (a, b) => {
        const [p, q] = [oklab(a), oklab(b)]
        return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
    }
    const token = (name) => {
        const probe = document.createElement('span')
        probe.style.color = `var(${name})`
        document.body.appendChild(probe)
        const value = getComputedStyle(probe).color
        probe.remove()
        return value
    }
    const tokens = () => {
        const card = token('--sp-card')
        const rgbOf = (name) => toRgb(token(name), card)
        return {
            card: toRgb(card),
            background: toRgb(token('--sp-background')),
            popover: toRgb(token('--sp-popover')),
            foreground: rgbOf('--sp-foreground'),
            muted: rgbOf('--sp-muted-foreground'),
            destructive: rgbOf('--sp-destructive'),
            info: rgbOf('--sp-info'),
            primary: rgbOf('--sp-primary'),
            primaryForeground: rgbOf('--sp-primary-foreground'),
            selection: rgbOf('--sp-selection'),
            signal: rgbOf('--sp-signal'),
            ring: rgbOf('--sp-ring'),
            border: rgbOf('--sp-border'),
        }
    }
    window.__qaColor = { toRgb, isTransparent, contrast, deltaE, token, tokens, luminance }
}

const requestsOf = async (scope, query = '') => {
    const response = await fetch(`${MOCK}/__mock/requests?scope=${scope}${query ? `&${query}` : ''}`)
    return (await response.json()).requests ?? []
}

const waitForRequest = async (scope, predicate, timeout = 8000) => {
    const started = Date.now()
    while (Date.now() - started < timeout) {
        const found = (await requestsOf(scope)).filter(predicate)
        if (found.length > 0) return found
        await new Promise((resolve) => setTimeout(resolve, 200))
    }
    return []
}

const withCalendar = async ({ width, theme, height, scale = 1, label = '' }, run) => {
    const context = await openContext(browser, { width, theme, height, deviceScaleFactor: scale })
    await context.addInitScript(COLOR_HELPERS)
    const page = await context.newPage()
    const messages = attachConsole(page)
    const id = `${label ? `${label}-` : ''}${width}${height ? `x${height}` : ''}-${theme}`
    try {
        await gotoCalendar(page)
        await page.evaluate(() => document.fonts.ready)
        await run({ page, context, id, scope: context.qa.scope, viewport: page.viewportSize() })
    } catch (error) {
        record(id, 'run', false, String(error).split('\n')[0].slice(0, 300))
    } finally {
        const qa = collectQa(context, messages)
        const problems = [...qa.consoleErrors, ...qa.hydration, ...qa.radix, ...qa.failedRequests.map((item) => `failed ${item.url}`), ...qa.badResponses.map((item) => `${item.status} ${item.url}`)]
        const warnings = messages.filter((item) => item.type === 'warning').map((item) => item.text)
        record(id, 'console/page errors, hydration, radix, bad requests = 0', problems.length === 0, [...new Set(problems)].join(' || ').slice(0, 400))
        if (warnings.length) record(id, 'console warnings', null, [...new Set(warnings)].join(' || ').slice(0, 300))
        await context.close()
    }
}

const mouseAway = async (page) => {
    const header = await page.locator("header[data-sticky-chrome='header'] h1").boundingBox()
    if (header) await page.mouse.move(header.x + 2, header.y + 2)
}

const activeInfo = (page) =>
    page.evaluate(() => {
        const element = document.activeElement
        const grid = document.querySelector('[role="grid"]')
        return {
            isGrid: element === grid,
            insideGrid: !!grid && grid.contains(element),
            tag: element?.tagName.toLowerCase() ?? null,
            label: element?.getAttribute('aria-label') ?? (element?.textContent ?? '').trim().slice(0, 30),
            focusVisible: element?.matches(':focus-visible') ?? false,
        }
    })

const selectedDate = (page) => page.locator('[role="gridcell"][aria-selected="true"]').first().getAttribute('aria-label').catch(() => null)

const barRect = async (page, title) => {
    const bar = page.locator(BAR, { hasText: title }).first()
    await bar.scrollIntoViewIfNeeded()
    const box = await bar.boundingBox()
    return { bar, box }
}

const tabIntoGrid = async (page) => {
    const prepared = await page.evaluate(() => {
        const grid = document.querySelector('[role="grid"]')
        const tabbable = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter((element) => {
            if (element.tabIndex < 0 || element.hasAttribute('disabled')) return false
            const rect = element.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden'
        })
        const index = tabbable.indexOf(grid)
        const previous = tabbable[index - 1]
        if (!previous) return false
        previous.focus()
        return document.activeElement === previous
    })
    if (prepared) await page.keyboard.press('Tab')
    let reached = (await activeInfo(page)).isGrid
    for (let step = 0; step < 60 && !reached; step += 1) {
        await page.keyboard.press('Tab')
        reached = (await activeInfo(page)).isGrid
    }
    return reached
}

const barStartDate = async (page, title) => {
    const label = await page.locator(BAR, { hasText: title }).first().getAttribute('aria-label')
    return label?.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? null
}

const cellBox = async (page, ymd) => page.locator(`[role="gridcell"][aria-label="${ymd}"]`).boundingBox()

const surfaceRect = (page, selector) =>
    page.evaluate((target) => {
        const element = [...document.querySelectorAll(target)].find((node) => {
            const rect = node.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0
        })
        if (!element) return null
        const rect = element.getBoundingClientRect()
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }
    }, selector)

const pixelsAt = async (page, points) => {
    const buffer = await page.screenshot({ type: 'png' })
    return page.evaluate(
        async ({ data, list }) => {
            const image = new Image()
            image.src = `data:image/png;base64,${data}`
            await image.decode()
            const canvas = document.createElement('canvas')
            canvas.width = image.width
            canvas.height = image.height
            const ctx = canvas.getContext('2d', { willReadFrequently: true })
            ctx.drawImage(image, 0, 0)
            const ratio = image.width / window.innerWidth
            return list.map(({ x, y }) => [...ctx.getImageData(Math.floor(x * ratio), Math.floor(y * ratio), 1, 1).data].slice(0, 3))
        },
        { data: buffer.toString('base64'), list: points },
    )
}

const edgeLineMatch = async (page, rect, expected, { inset = 0 } = {}) => {
    const sides = {
        top: [-1, -0.5, 0, 0.25, 0.5, 0.75, 1, 1.5].map((offset) => ({ x: rect.left + rect.width / 2, y: rect.top + inset + offset })),
        bottom: [-1.5, -1, -0.75, -0.5, -0.25, 0, 0.5, 1].map((offset) => ({ x: rect.left + rect.width / 2, y: rect.bottom - inset + offset })),
        left: [-1, -0.5, 0, 0.25, 0.5, 0.75, 1, 1.5].map((offset) => ({ x: rect.left + inset + offset, y: rect.top + rect.height / 2 + 6 })),
        right: [-1.5, -1, -0.75, -0.5, -0.25, 0, 0.5, 1].map((offset) => ({ x: rect.right - inset + offset, y: rect.top + rect.height / 2 + 6 })),
    }
    const names = Object.keys(sides)
    const pixels = await pixelsAt(page, names.flatMap((name) => sides[name]))
    const result = {}
    names.forEach((name, index) => {
        const slice = pixels.slice(index * 8, index * 8 + 8)
        result[name] = Math.min(...slice.map((pixel) => rgbDistance(pixel, expected)))
    })
    return result
}

const gridFacts = (page) =>
    page.evaluate(() => {
        const C = window.__qaColor
        const T = C.tokens()
        const box = (element) => {
            const rect = element.getBoundingClientRect()
            return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }
        }
        const grid = document.querySelector('[role="grid"]')
        const main = grid.closest('main')
        const weekday = grid.querySelector(':scope > [role="row"]')
        const headers = [...weekday.querySelectorAll('[role="columnheader"]')]
        const rows = [...grid.querySelectorAll('[data-week-row]')]
        const pad = (value) => String(value).padStart(2, '0')
        const now = new Date()
        const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
        const currentMonth = rows[1].querySelector('[role="gridcell"]').getAttribute('aria-label').slice(0, 7)
        const cells = rows.flatMap((row, wi) =>
            [...row.querySelectorAll(':scope > [role="gridcell"]')].map((cell, di) => {
                const style = getComputedStyle(cell)
                const numberLine = cell.firstElementChild
                const number = numberLine.firstElementChild
                const numberStyle = getComputedStyle(number)
                const date = cell.getAttribute('aria-label')
                return {
                    date,
                    wi,
                    di,
                    rect: box(cell),
                    borders: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].map(parseFloat),
                    borderColor: C.toRgb(style.borderRightColor, `rgb(${T.card})`),
                    bg: C.toRgb(style.backgroundColor, `rgb(${T.card})`),
                    color: C.toRgb(style.color, `rgb(${T.card})`),
                    numberColor: C.toRgb(numberStyle.color, `rgb(${T.card})`),
                    numberRect: box(number),
                    numberRadius: numberStyle.borderTopLeftRadius,
                    numberBg: C.isTransparent(numberStyle.backgroundColor) ? null : C.toRgb(numberStyle.backgroundColor),
                    numberWeight: numberStyle.fontWeight,
                    outline: style.outlineStyle,
                    isSelected: cell.getAttribute('aria-selected') === 'true',
                    isToday: date === today,
                    inMonth: date.slice(0, 7) === currentMonth,
                }
            }),
        )
        const bars = [...grid.querySelectorAll('[data-week-row] .pointer-events-auto > [role="button"]')].map((bar) => {
            const row = bar.closest('[data-week-row]')
            const layer = bar.closest('.pointer-events-none.absolute')
            const style = getComputedStyle(bar)
            const titleSpan = bar.querySelector(':scope > span.truncate')
            const titleStyle = titleSpan ? getComputedStyle(titleSpan) : null
            const time = titleSpan?.querySelector(':scope > span') ?? null
            const layers = [...bar.querySelectorAll(':scope > span[aria-hidden="true"]')]
            const label = bar.getAttribute('aria-label') ?? ''
            const [, eventTitle = '', eventStart = ''] = label.match(/^(.*), (\d{4}-\d{2}-\d{2})(?: - \d{4}-\d{2}-\d{2})?$/) ?? []
            const rowRect = row.getBoundingClientRect()
            const barRect = bar.getBoundingClientRect()
            const startCol = Math.round((barRect.left - rowRect.left - 1) / (rowRect.width / 7))
            const firstCellDate = row.querySelectorAll(':scope > [role="gridcell"]')[startCol]?.getAttribute('aria-label') ?? null
            return {
                label,
                eventTitle,
                eventStart,
                firstCellDate,
                isStartFragment: firstCellDate === eventStart,
                wi: rows.indexOf(row),
                rect: box(bar),
                layerRect: box(layer),
                text: titleSpan ? titleSpan.textContent : '',
                titleText: titleSpan ? [...titleSpan.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent).join('') : '',
                titleRect: titleSpan ? box(titleSpan) : null,
                titleStyle: titleStyle ? { textOverflow: titleStyle.textOverflow, whiteSpace: titleStyle.whiteSpace, overflowX: titleStyle.overflowX } : null,
                titleClipped: titleSpan ? titleSpan.scrollWidth > titleSpan.clientWidth + 0.5 : false,
                hasTitle: !!titleSpan,
                paddingStart: style.paddingLeft,
                radiusStart: style.borderTopLeftRadius,
                time: time ? { text: time.textContent, display: getComputedStyle(time).display } : null,
                color: C.toRgb(style.color, `rgb(${T.card})`),
                weight: style.fontWeight,
                strip: layers.length > 1,
                layerCount: layers.length,
            }
        })
        const more = [...grid.querySelectorAll('[data-week-row] button')]
            .filter((button) => /더보기/.test(button.textContent ?? ''))
            .map((button) => {
                const span = button.querySelector('span.truncate')
                return {
                    wi: rows.indexOf(button.closest('[data-week-row]')),
                    rect: box(button),
                    text: button.textContent.trim(),
                    ellipsis: span ? getComputedStyle(span).textOverflow : null,
                    clipped: span ? span.scrollWidth > span.clientWidth + 1 : null,
                    buttonOverflow: button.scrollWidth - button.clientWidth,
                }
            })
        const weekdayStyle = getComputedStyle(weekday)
        return {
            tokens: T,
            viewport: { width: document.documentElement.clientWidth, height: innerHeight },
            today,
            currentMonth,
            main: box(main),
            grid: box(grid),
            gridScroll: { scrollHeight: grid.scrollHeight, clientHeight: grid.clientHeight, scrollWidth: grid.scrollWidth, clientWidth: grid.clientWidth },
            weekday: {
                rect: box(weekday),
                position: weekdayStyle.position,
                borderBottom: parseFloat(weekdayStyle.borderBottomWidth),
                bg: C.toRgb(weekdayStyle.backgroundColor),
                headers: headers.map((header) => {
                    const style = getComputedStyle(header)
                    return { rect: box(header), borderEnd: parseFloat(style.borderRightWidth), color: C.toRgb(style.color, `rgb(${T.card})`), text: header.textContent }
                }),
            },
            rows: rows.map((row) => ({ rect: box(row), minHeight: parseFloat(row.style.minHeight) })),
            cells,
            bars,
            more,
        }
    })

const checkGridLayout = async (page, id, width) => {
    const facts = await gridFacts(page)
    const T = facts.tokens
    const C = (a, b) => page.evaluate(([x, y]) => window.__qaColor.contrast(x, y), [a, b])
    const DE = (a, b) => page.evaluate(([x, y]) => window.__qaColor.deltaE(x, y), [a, b])
    const { main, grid, viewport, weekday, rows, cells, bars, more } = facts
    const isScrolling = facts.gridScroll.scrollHeight > facts.gridScroll.clientHeight + 1

    record(id, 'grid fills main (left/right/top/bottom)', near(grid.left, main.left, 0.5) && near(grid.right, main.right, 0.5) && near(grid.top, main.top, 0.5) && near(grid.bottom, main.bottom, 0.5), `grid ${fmt(grid)} main ${fmt(main)}`)
    record(id, 'main reaches viewport right and bottom', near(main.right, viewport.width, 0.5) && near(main.bottom, viewport.height, 0.5), `main right=${main.right} bottom=${main.bottom} viewport=${viewport.width}x${viewport.height}`)
    record(id, 'grid has no horizontal scroll', facts.gridScroll.scrollWidth <= facts.gridScroll.clientWidth, `scrollW=${facts.gridScroll.scrollWidth} clientW=${facts.gridScroll.clientWidth}`)

    const weekdayHeight = width < 768 ? 32 : 40
    record(id, `weekday row height ${weekdayHeight}, 1px bottom line, sticky`, near(weekday.rect.height, weekdayHeight, 0.5) && weekday.borderBottom === 1 && weekday.position === 'sticky', `h=${weekday.rect.height} border=${weekday.borderBottom} pos=${weekday.position}`)
    if (width >= 768) record(id, 'weekday row bottom at y=84 (header 44 + 40)', near(weekday.rect.bottom, 84, 0.5), `bottom=${weekday.rect.bottom}`)
    if (width < 768) record(id, 'weekday row bottom at y=72 (header 40 + 32)', near(weekday.rect.bottom, 72, 0.5), `bottom=${weekday.rect.bottom}`)
    record(id, 'weekday headers: 1px end line on 6, none on last', weekday.headers.length === 7 && weekday.headers.every((header, index) => header.borderEnd === (index === 6 ? 0 : 1)), weekday.headers.map((header) => header.borderEnd).join(','))
    record(id, 'weekday bg is card', rgbDistance(weekday.bg, T.card) <= 3, `bg=${weekday.bg} card=${T.card}`)
    const sundayHeader = await C(weekday.headers[0].color, T.card)
    const saturdayHeader = await C(weekday.headers[6].color, T.card)
    record(
        id,
        'weekday Sunday destructive, Saturday info, contrast >= 4.5',
        rgbDistance(weekday.headers[0].color, T.destructive) <= 3 && rgbDistance(weekday.headers[6].color, T.info) <= 3 && sundayHeader >= 4.5 && saturdayHeader >= 4.5,
        `sun=${sundayHeader.toFixed(2)} sat=${saturdayHeader.toFixed(2)}`,
    )

    record(id, '6 week rows, 42 cells', rows.length === 6 && cells.length === 42, `rows=${rows.length} cells=${cells.length}`)
    const contiguous = rows.every((row, index) => (index === 0 ? near(row.rect.top, weekday.rect.bottom, 0.6) : near(row.rect.top, rows[index - 1].rect.bottom, 0.6)))
    record(id, 'week rows start under weekday row and are contiguous', contiguous, rows.map((row) => row.rect.top.toFixed(1)).join(','))
    const effectiveMin = rows.map((row) => Math.max(row.minHeight, 120))
    if (!isScrolling) {
        record(id, 'last week row ends at grid bottom (no empty band)', near(rows[5].rect.bottom, grid.bottom, 1), `lastBottom=${rows[5].rect.bottom.toFixed(1)} gridBottom=${grid.bottom.toFixed(1)}`)
        const grown = rows.filter((row, index) => row.rect.height > effectiveMin[index] + 1).map((row) => row.rect.height)
        record(id, 'rows share the remaining height equally', grown.length === 0 || Math.max(...grown) - Math.min(...grown) <= 1, `heights=${rows.map((row) => row.rect.height.toFixed(1)).join(',')} min=${effectiveMin.join(',')}`)
    } else {
        record(id, 'grid scrolls vertically: rows at their min height', rows.every((row, index) => near(row.rect.height, effectiveMin[index], 1)), `heights=${rows.map((row) => row.rect.height.toFixed(1)).join(',')} min=${effectiveMin.join(',')} scrollH=${facts.gridScroll.scrollHeight} clientH=${facts.gridScroll.clientHeight}`)
        const scrolled = await page.evaluate(() => {
            const element = document.querySelector('[role="grid"]')
            element.scrollTop = element.scrollHeight
            const weekdayRow = element.querySelector(':scope > [role="row"]').getBoundingClientRect()
            const rowsAll = [...element.querySelectorAll('[data-week-row]')]
            const last = rowsAll[rowsAll.length - 1].getBoundingClientRect()
            const gridRect = element.getBoundingClientRect()
            const result = { weekdayTop: weekdayRow.top, gridTop: gridRect.top, lastBottom: last.bottom, gridBottom: gridRect.bottom, scrollTop: element.scrollTop }
            element.scrollTop = 0
            return result
        })
        record(id, 'scrolled to bottom: weekday row stays on top, last row meets grid bottom', near(scrolled.weekdayTop, scrolled.gridTop, 0.5) && near(scrolled.lastBottom, scrolled.gridBottom, 1), JSON.stringify(scrolled))
    }

    const colWidth = rows[0].rect.width / 7
    const borderIssues = cells.filter((cell) => {
        const [top, right, bottom, left] = cell.borders
        return top !== 0 || left !== 0 || right !== (cell.di === 6 ? 0 : 1) || bottom !== (cell.wi === 5 ? 0 : 1)
    })
    record(id, 'cell lines: 1px end/bottom, none on last column and last week', borderIssues.length === 0, borderIssues.slice(0, 4).map((cell) => `${cell.date}:${cell.borders.join('/')}`).join(' '))
    record(id, 'cell line color is border token', cells.every((cell) => rgbDistance(cell.borderColor, T.border) <= 3), `cell=${cells[0].borderColor} border=${T.border}`)
    const misplaced = cells.filter((cell) => !near(cell.rect.left, rows[cell.wi].rect.left + cell.di * colWidth, 1) || !near(cell.rect.width, colWidth, 1))
    record(id, 'cells sit on 7 equal columns', misplaced.length === 0, `colW=${colWidth.toFixed(2)} bad=${misplaced.slice(0, 3).map((cell) => cell.date).join(',')}`)

    const expectedBg = (cell) => {
        if (cell.isSelected) return T.selection
        return cell.inMonth ? T.card : T.background
    }
    const wrongBg = cells.filter((cell) => cell.outline === 'none' && rgbDistance(cell.bg, expectedBg(cell)) > 3)
    record(id, 'cell bg: in-month card, other-month background, selected selection', wrongBg.length === 0, wrongBg.slice(0, 4).map((cell) => `${cell.date}:${cell.bg} want ${expectedBg(cell)}`).join(' '))
    const otherMonthGap = await C(T.background, T.card)
    const otherMonthDelta = await DE(T.background, T.card)
    record(id, 'other-month vs in-month bg difference', null, `contrast=${otherMonthGap.toFixed(3)} dE_ok=${otherMonthDelta.toFixed(4)} background=${T.background} card=${T.card}`)
    const sunday = cells.find((cell) => cell.di === 0 && cell.inMonth && !cell.isToday)
    const saturday = cells.find((cell) => cell.di === 6 && cell.inMonth && !cell.isToday)
    const otherMonth = cells.find((cell) => !cell.inMonth)
    const sundayContrast = await C(sunday.numberColor, T.card)
    const saturdayContrast = await C(saturday.numberColor, T.card)
    const otherMonthContrast = await C(otherMonth.numberColor, T.background)
    record(
        id,
        'weekend numbers destructive / info with contrast >= 4.5',
        rgbDistance(sunday.numberColor, T.destructive) <= 3 && rgbDistance(saturday.numberColor, T.info) <= 3 && sundayContrast >= 4.5 && saturdayContrast >= 4.5,
        `sun ${sunday.date}=${sundayContrast.toFixed(2)} sat ${saturday.date}=${saturdayContrast.toFixed(2)}`,
    )
    record(id, 'other-month number muted with contrast >= 4.5', rgbDistance(otherMonth.numberColor, T.muted) <= 3 && otherMonthContrast >= 4.5, `${otherMonth.date} contrast=${otherMonthContrast.toFixed(2)}`)
    const today = cells.find((cell) => cell.isToday)
    if (today) {
        const chipContrast = today.numberBg ? await C(today.numberColor, today.numberBg) : 0
        const chipVsCell = today.numberBg ? await C(today.numberBg, today.bg) : 0
        record(
            id,
            'today chip: control radius 2px, primary fill, text contrast >= 4.5, weight 600',
            today.numberRadius === '2px' && rgbDistance(today.numberBg, T.primary) <= 3 && rgbDistance(today.numberColor, T.primaryForeground) <= 3 && chipContrast >= 4.5 && today.numberWeight === '600',
            `radius=${today.numberRadius} bg=${today.numberBg} text=${chipContrast.toFixed(2)} chipVsCell=${chipVsCell.toFixed(2)} weight=${today.numberWeight}`,
        )
    } else record(id, 'today chip', null, 'today not in the visible month')
    const selected = cells.filter((cell) => cell.isSelected)
    record(id, 'selected date cell (default today) uses selection', selected.length === 1 && rgbDistance(selected[0].bg, T.selection) <= 3, selected.map((cell) => `${cell.date}:${cell.bg}`).join(' '))

    const visibleBars = bars.filter((bar) => bar.rect.width > 0 && bar.rect.top < bar.layerRect.bottom)
    const offGrid = visibleBars.filter((bar) => {
        const row = rows[bar.wi].rect
        const startCol = (bar.rect.left - row.left - 1) / colWidth
        const span = (bar.rect.width + 2) / colWidth
        const laneOffset = (bar.rect.top - row.top - 28) / 28
        return Math.abs(startCol - Math.round(startCol)) * colWidth > 0.6 || Math.abs(span - Math.round(span)) * colWidth > 0.6 || Math.abs(laneOffset - Math.round(laneOffset)) * 28 > 0.6 || !near(bar.rect.height, 24, 0.1)
    })
    record(id, 'bars: left/width on column lines (+1px / -2px), lanes on 28px, height 24', offGrid.length === 0, `n=${visibleBars.length} bad=${offGrid.slice(0, 3).map((bar) => `${bar.label} ${fmt(bar.rect)}`).join(' | ')}`)
    const covering = visibleBars.filter((bar) => {
        const rowCells = cells.filter((cell) => cell.wi === bar.wi && cell.rect.right > bar.rect.left + 1 && cell.rect.left < bar.rect.right - 1)
        return bar.rect.top < rows[bar.wi].rect.top + 28 - 0.5 || rowCells.some((cell) => cell.numberRect.bottom > bar.rect.top + 0.5)
    })
    record(id, 'bars start below date numbers (top-7, no overlap)', covering.length === 0, covering.slice(0, 3).map((bar) => bar.label).join(' | '))
    record(id, 'bars: text foreground, weight 500', visibleBars.every((bar) => rgbDistance(bar.color, T.foreground) <= 3 && bar.weight === '500'), `${visibleBars[0]?.color} fg=${T.foreground}`)
    const startBars = visibleBars.filter((bar) => bar.isStartFragment)
    const continuationBars = visibleBars.filter((bar) => !bar.isStartFragment)
    const untitled = visibleBars.filter((bar) => !bar.hasTitle || bar.titleText !== bar.eventTitle)
    record(id, 'D-43 every fragment shows its event title (start, later weeks, started before the grid)', untitled.length === 0 && continuationBars.length > 0, `start=${startBars.length} continuation=${continuationBars.length} bad=${untitled.slice(0, 3).map((bar) => `${bar.label}:"${bar.titleText}"`).join(' | ')}`)
    const badTruncation = visibleBars.filter((bar) => !bar.titleStyle || bar.titleStyle.textOverflow !== 'ellipsis' || bar.titleStyle.whiteSpace !== 'nowrap' || bar.titleStyle.overflowX !== 'hidden' || bar.titleRect.height > 20 || bar.titleRect.right > bar.rect.right + 0.5)
    record(id, 'D-43 titles stay on one line and end with an ellipsis inside the bar', badTruncation.length === 0, `bad=${badTruncation.slice(0, 3).map((bar) => bar.label).join(' | ')} clipped(continuation)=${continuationBars.filter((bar) => bar.titleClipped).map((bar) => bar.eventTitle.slice(0, 10)).join(',')}`)
    const badStart = startBars.filter((bar) => !bar.strip || bar.layerCount !== 2 || bar.paddingStart !== '10px' || bar.radiusStart !== '2px')
    const badContinuation = continuationBars.filter((bar) => bar.strip || bar.layerCount !== 1 || bar.paddingStart !== '6px' || bar.radiusStart !== '0px' || bar.time)
    record(id, 'D-43 4px strip, start padding, start radius and start time only on the start fragment', badStart.length === 0 && badContinuation.length === 0, `badStart=${badStart.slice(0, 2).map((bar) => `${bar.label} ${bar.paddingStart}/${bar.radiusStart}/${bar.layerCount}`).join(' | ')} badContinuation=${badContinuation.slice(0, 2).map((bar) => `${bar.label} ${bar.paddingStart}/${bar.radiusStart}/${bar.layerCount}/${bar.time?.text ?? '-'}`).join(' | ')}`)
    const tripContinuation = continuationBars.find((bar) => bar.eventTitle === '주 넘김 출장')
    const beforeGrid = continuationBars.find((bar) => bar.eventTitle === '월 넘김 전월 행사' && bar.wi === 0)
    record(id, 'D-43 seeded cases: week-crossing trip continuation and the event starting before the grid show titles', !!tripContinuation && !!beforeGrid && !!beforeGrid.eventStart && beforeGrid.eventStart < beforeGrid.firstCellDate, `trip=${tripContinuation?.titleText ?? 'none'} beforeGrid=${beforeGrid ? `${beforeGrid.eventStart} < ${beforeGrid.firstCellDate} "${beforeGrid.titleText}"` : 'none'}`)
    const timed = startBars.filter((bar) => bar.time)
    const wantDisplay = width >= 900 ? 'inline' : 'none'
    record(id, `time label display ${wantDisplay} (900px branch)`, timed.length > 0 && timed.every((bar) => bar.time.display === wantDisplay), `timed=${timed.length} displays=${[...new Set(timed.map((bar) => bar.time.display))].join(',')}`)

    const moreBad = more.filter((button) => {
        const row = rows[button.wi].rect
        const col = (button.rect.left - row.left - 1) / colWidth
        return Math.abs(col - Math.round(col)) * colWidth > 0.6 || !near(button.rect.width + 2, colWidth, 0.6) || !near(button.rect.top, row.top + 28 + 3 * 28, 0.6) || !near(button.rect.height, 24, 0.1) || button.ellipsis !== 'ellipsis' || button.buttonOverflow > 1
    })
    record(id, 'more buttons: inside their column, lane 4, 24px, ellipsis', more.length > 0 && moreBad.length === 0, more.map((button) => `${button.text}${button.clipped ? '(truncated)' : ''} w=${button.rect.width.toFixed(1)}`).join(' | '))
    const moreOverBar = more.filter((button) => visibleBars.some((bar) => bar.wi === button.wi && bar.rect.left < button.rect.right - 1 && bar.rect.right > button.rect.left + 1 && near(bar.rect.top, button.rect.top, 1)))
    record(id, 'more buttons do not overlap a bar in lane 4', moreOverBar.length === 0, moreOverBar.map((button) => button.text).join(' | '))

    const audit = await measure(page)
    const gridRadius = audit.radius.filter((entry) => !/\br=2\b/.test(entry))
    record(id, 'no radius above control radius (outside overlays)', gridRadius.length === 0, gridRadius.slice(0, 4).join(' | '))
    record(id, 'no weight >= 700', audit.weight.length === 0, audit.weight.slice(0, 4).join(' | '))
    record(id, 'no shadow outside overlays', audit.shadow.length === 0, audit.shadow.slice(0, 4).join(' | '))
    record(id, 'no double borders', audit.doubleBorders.length === 0, audit.doubleBorders.slice(0, 4).join(' | '))
    record(id, 'no panel overflow', audit.panelOverflow.length === 0, audit.panelOverflow.join(' | '))
    record(id, 'doc horizontal overflow 0', audit.docOverflow === 0, `overflow=${audit.docOverflow}`)
    const clippedNonBar = audit.textClipped.filter((entry) => !/\[aria=|span\.truncate/.test(entry))
    record(id, 'very short text truncated (non bar)', clippedNonBar.length === 0 ? true : null, `${clippedNonBar.slice(0, 4).join(' | ')} (bar/more truncations=${audit.textClipped.length - clippedNonBar.length})`)
    record(id, 'bright surfaces in dark / dark surfaces in light', audit.brightInDark.length + audit.darkInLight.length === 0, [...audit.brightInDark, ...audit.darkInLight].slice(0, 4).join(' | '))
    return facts
}

const tintFacts = (page) =>
    page.evaluate(() => {
        const C = window.__qaColor
        const T = C.tokens()
        const bars = [...document.querySelectorAll('[data-week-row] .pointer-events-auto > [role="button"]')].filter((bar) => bar.getBoundingClientRect().width > 0)
        const samples = {}
        for (const bar of bars) {
            const layers = [...bar.querySelectorAll(':scope > span[aria-hidden="true"]')]
            const [tint, strip] = layers
            const colorClass = tint.className.match(/\bbg-[a-z]+-\d{2,3}\b/)?.[0] ?? '(none)'
            if (samples[colorClass]?.hasStrip) continue
            const barStyle = getComputedStyle(bar)
            const barBg = C.toRgb(barStyle.backgroundColor)
            const tintStyle = getComputedStyle(tint)
            const opacity = Number(tintStyle.opacity)
            const tintTransparent = C.isTransparent(tintStyle.backgroundColor)
            const composite = C.toRgb(tintStyle.backgroundColor, `rgb(${barBg})`, opacity)
            const stripRgb = strip ? C.toRgb(getComputedStyle(strip).backgroundColor, `rgb(${barBg})`) : null
            const stripTransparent = strip ? C.isTransparent(getComputedStyle(strip).backgroundColor) : null
            const text = C.toRgb(barStyle.color, `rgb(${composite})`)
            const time = bar.querySelector(':scope > span.truncate > span')
            const timeRgb = time ? C.toRgb(getComputedStyle(time).color, `rgb(${composite})`) : null
            samples[colorClass] = {
                label: bar.getAttribute('aria-label'),
                opacity,
                tintTransparent,
                composite,
                card: barBg,
                deltaCard: C.deltaE(composite, barBg),
                deltaBackground: C.deltaE(composite, T.background),
                contrastCard: C.contrast(composite, barBg),
                textContrast: C.contrast(text, composite),
                timeContrast: timeRgb ? C.contrast(timeRgb, composite) : null,
                hasStrip: !!strip,
                stripTransparent,
                stripContrastCard: stripRgb ? C.contrast(stripRgb, barBg) : null,
                stripDelta: stripRgb ? C.deltaE(stripRgb, barBg) : null,
            }
        }
        const keys = Object.keys(samples)
        let closest = { pair: '', delta: Infinity }
        for (let i = 0; i < keys.length; i += 1) {
            for (let j = i + 1; j < keys.length; j += 1) {
                if (samples[keys[i]].tintTransparent || samples[keys[j]].tintTransparent) continue
                const delta = C.deltaE(samples[keys[i]].composite, samples[keys[j]].composite)
                if (delta < closest.delta) closest = { pair: `${keys[i]}~${keys[j]}`, delta }
            }
        }
        return { samples, closest }
    })

const PALETTE = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-green-500', 'bg-emerald-500', 'bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 'bg-pink-500', 'bg-slate-400']
const TINT_MIN_DELTA = 0.03

const CHECKS = {
    layout: async () => {
        const scenes = [...allCombos().map(([width, theme]) => ({ width, theme })), ...(WIDTHS.includes(1280) ? THEMES.map((theme) => ({ width: 1280, theme, height: 600 })) : [])]
        for (const scene of scenes) {
            await withCalendar({ ...scene, label: 'layout' }, async ({ page, id }) => {
                await mouseAway(page)
                await checkGridLayout(page, id, scene.width)
                await page.screenshot({ path: shotPath(`layout-${scene.width}${scene.height ? `x${scene.height}` : ''}-${scene.theme}`) })
            })
        }
    },

    tint: async () => {
        for (const [width, theme] of combos([[1280, 'dark'], [1280, 'light'], [380, 'dark']])) {
            await withCalendar({ width, theme, label: 'tint', scale: 2 }, async ({ page, id }) => {
                await mouseAway(page)
                const { samples, closest } = await tintFacts(page)
                for (const color of PALETTE) {
                    const sample = samples[color]
                    if (!sample) {
                        record(id, `${color} bar present`, false, 'no bar with this color')
                        continue
                    }
                    record(
                        id,
                        `${color} tint visible vs card (dE_ok >= ${TINT_MIN_DELTA})`,
                        !sample.tintTransparent && sample.deltaCard >= TINT_MIN_DELTA,
                        `opacity=${sample.opacity} dE=${sample.deltaCard.toFixed(4)} contrast=${sample.contrastCard.toFixed(3)} dE_vs_background=${sample.deltaBackground.toFixed(4)} (${sample.label})`,
                    )
                    record(id, `${color} text >= 4.5 on tint`, sample.textContrast >= 4.5 && (sample.timeContrast === null || sample.timeContrast >= 4.5), `text=${sample.textContrast.toFixed(2)} time=${sample.timeContrast?.toFixed(2) ?? '-'}`)
                    record(id, `${color} start strip drawn`, sample.hasStrip && !sample.stripTransparent, `strip contrast vs card=${sample.stripContrastCard?.toFixed(2)} dE=${sample.stripDelta?.toFixed(3)}`)
                }
                const outside = Object.entries(samples).filter(([color]) => !PALETTE.includes(color))
                for (const [color, sample] of outside) {
                    record(id, `out-of-palette ${color}: tint and strip drawn`, !sample.tintTransparent && sample.hasStrip && !sample.stripTransparent, `tintTransparent=${sample.tintTransparent} stripTransparent=${sample.stripTransparent} (${sample.label})`)
                }
                const outOfPalette = await page.evaluate(() => {
                    const bar = [...document.querySelectorAll('[data-week-row] .pointer-events-auto > [role="button"]')].find((element) => element.getAttribute('aria-label')?.startsWith('팔레트 밖 색'))
                    if (!bar) return null
                    const [tint, strip] = [...bar.querySelectorAll(':scope > span[aria-hidden="true"]')]
                    return { tint: !window.__qaColor.isTransparent(getComputedStyle(tint).backgroundColor), strip: !!strip && !window.__qaColor.isTransparent(getComputedStyle(strip).backgroundColor), classes: tint.className.match(/\bbg-[a-z]+-\d{2,3}\b/)?.[0] ?? null }
                })
                record(id, 'out-of-palette group color (bg-teal-500) drawn with the fallback tint and strip', !!outOfPalette && outOfPalette.tint && outOfPalette.strip, JSON.stringify(outOfPalette))
                record(id, 'closest pair of group tints', null, `${closest.pair} dE=${closest.delta.toFixed(4)}`)
                const grid = await page.locator(GRID).boundingBox()
                await page.screenshot({ path: shotPath(`tint-${width}-${theme}`), clip: { x: grid.x, y: grid.y, width: Math.min(grid.width, 1024), height: Math.min(grid.height, 560) } })
            })
        }
    },

    focus: async () => {
        for (const [width, theme] of combos([[1280, 'dark'], [1280, 'light'], [380, 'light']])) {
            await withCalendar({ width, theme, label: 'focus', scale: 2 }, async ({ page, id }) => {
                const tokens = await page.evaluate(() => window.__qaColor.tokens())
                const signalVsRing = await page.evaluate(([a, b]) => window.__qaColor.deltaE(a, b), [tokens.signal, tokens.ring])
                record(id, 'signal and ring colors are distinct', signalVsRing > 0.1, `dE=${signalVsRing.toFixed(3)} signal=${tokens.signal} ring=${tokens.ring}`)

                const title = width < 768 ? '주 넘김 출장' : '3일 워크숍'
                const { bar, box } = await barRect(page, title)
                await bar.click({ position: { x: Math.min(30, box.width / 2), y: 12 } })
                await page.waitForTimeout(200)
                await mouseAway(page)
                await page.waitForTimeout(250)
                const selectedStyle = await bar.evaluate((element) => {
                    const style = getComputedStyle(element)
                    return { style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset, color: window.__qaColor.toRgb(style.outlineColor), focusVisible: element.matches(':focus-visible'), focused: document.activeElement === element }
                })
                record(id, 'selected bar: 1px signal outline inset (-1px)', selectedStyle.style === 'solid' && selectedStyle.width === '1px' && selectedStyle.offset === '-1px' && rgbDistance(selectedStyle.color, tokens.signal) <= 3, JSON.stringify(selectedStyle))
                const selectedBox = await bar.boundingBox()
                const selectedEdges = await edgeLineMatch(page, { left: selectedBox.x, top: selectedBox.y, right: selectedBox.x + selectedBox.width, bottom: selectedBox.y + selectedBox.height, width: selectedBox.width, height: selectedBox.height }, tokens.signal)
                record(id, 'selected bar: signal line visible on all four sides (pixels)', Object.values(selectedEdges).every((distance) => distance <= 45), JSON.stringify(Object.fromEntries(Object.entries(selectedEdges).map(([key, value]) => [key, Math.round(value)]))))
                await page.screenshot({ path: shotPath(`focus-selected-${width}-${theme}`), clip: { x: Math.max(0, selectedBox.x - 20), y: selectedBox.y - 20, width: Math.min(selectedBox.width + 40, width - Math.max(0, selectedBox.x - 20)), height: 64 } })

                const reached = await tabIntoGrid(page)
                await page.waitForTimeout(200)
                const gridFocus = await page.evaluate(() => {
                    const grid = document.querySelector('[role="grid"]')
                    const main = grid.closest('main')
                    const after = getComputedStyle(main, '::after')
                    const rect = main.getBoundingClientRect()
                    return {
                        focusVisible: grid.matches(':focus-visible'),
                        display: after.display,
                        borders: [after.borderTopWidth, after.borderRightWidth, after.borderBottomWidth, after.borderLeftWidth],
                        color: window.__qaColor.toRgb(after.borderTopColor),
                        zIndex: after.zIndex,
                        main: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                    }
                })
                record(id, 'Tab into grid: main::after 1px ring on four sides', reached && gridFocus.focusVisible && gridFocus.display === 'block' && gridFocus.borders.every((value) => value === '1px') && rgbDistance(gridFocus.color, tokens.ring) <= 3, JSON.stringify({ ...gridFocus, main: undefined }))
                const mainEdges = await edgeLineMatch(page, gridFocus.main, tokens.ring)
                record(id, 'grid focus line visible on all four sides (pixels)', Object.values(mainEdges).every((distance) => distance <= 30), JSON.stringify(Object.fromEntries(Object.entries(mainEdges).map(([key, value]) => [key, Math.round(value)]))))
                await page.screenshot({ path: shotPath(`focus-grid-${width}-${theme}`) })

                await page.keyboard.press('Tab')
                await page.waitForTimeout(200)
                const barFocus = await page.evaluate(() => {
                    const element = document.activeElement
                    const style = getComputedStyle(element)
                    const rect = element.getBoundingClientRect()
                    return {
                        isBar: element.matches('[data-week-row] .pointer-events-auto > [role="button"]'),
                        label: element.getAttribute('aria-label'),
                        focusVisible: element.matches(':focus-visible'),
                        style: style.outlineStyle,
                        width: style.outlineWidth,
                        offset: style.outlineOffset,
                        color: window.__qaColor.toRgb(style.outlineColor),
                        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                    }
                })
                record(id, 'Tab to a bar: 1px ring outline inset', barFocus.isBar && barFocus.focusVisible && barFocus.style === 'solid' && barFocus.width === '1px' && barFocus.offset === '-1px' && rgbDistance(barFocus.color, tokens.ring) <= 3, JSON.stringify({ ...barFocus, rect: undefined }))
                if (barFocus.isBar) {
                    const ringEdges = await edgeLineMatch(page, barFocus.rect, tokens.ring)
                    record(id, 'focused bar: ring line visible on all four sides (pixels)', Object.values(ringEdges).every((distance) => distance <= 45), JSON.stringify(Object.fromEntries(Object.entries(ringEdges).map(([key, value]) => [key, Math.round(value)]))))
                    await page.screenshot({ path: shotPath(`focus-bar-${width}-${theme}`), clip: { x: Math.max(0, barFocus.rect.left - 20), y: barFocus.rect.top - 20, width: Math.min(barFocus.rect.width + 40, width - Math.max(0, barFocus.rect.left - 20)), height: 64 } })
                }
                const skipped = await page.evaluate(() => [...document.querySelectorAll('[data-week-row] [role="button"][aria-label$="조절"]')].every((handle) => handle.tabIndex === -1))
                record(id, 'resize handles are out of the Tab order', skipped)

                const emptyDate = await findEmptyDate(page)
                const cell = await cellBox(page, emptyDate)
                await page.mouse.click(cell.x + cell.width / 2, cell.y + cell.height - 8)
                await page.waitForTimeout(200)
                const afterClick = await page.evaluate(() => {
                    const grid = document.querySelector('[role="grid"]')
                    return { focused: document.activeElement === grid, focusVisible: grid.matches(':focus-visible'), display: getComputedStyle(grid.closest('main'), '::after').display }
                })
                record(id, 'mouse click on a cell: grid focused, no focus line', afterClick.focused && !afterClick.focusVisible && afterClick.display === 'none', JSON.stringify(afterClick))
            })
        }
    },

    more: async () => {
        const scenes = [...combos([[380, 'dark'], [380, 'light'], [768, 'light'], [1280, 'dark'], [1280, 'light'], [1920, 'dark']]), ...combos([[1280, 'dark']]).map(([width, theme]) => [width, theme, 360])]
        for (const [width, theme, height] of scenes) {
            await withCalendar({ width, theme, height, label: 'more' }, async ({ page, id, viewport }) => {
                const facts = await gridFacts(page)
                const busy = facts.more[0]
                record(id, 'more label', null, facts.more.map((button) => `${button.text} truncated=${button.clipped}`).join(' | '))
                const button = page.locator('[data-week-row] button', { hasText: '더보기' }).first()
                await button.click()
                await page.waitForSelector(DRAWER, { state: 'visible' })
                await page.waitForTimeout(500)
                const drawer = await page.evaluate(() => {
                    const content = document.querySelector('[data-slot=drawer-content]')
                    const rect = content.getBoundingClientRect()
                    const list = content.querySelector(':scope > .overflow-y-auto')
                    const rows = [...content.querySelectorAll('[data-slot=item]')].map((item) => {
                        const swatch = item.querySelector('span[aria-hidden="true"]')
                        const title = item.querySelector('p')
                        const trailing = item.lastElementChild?.querySelector('span')
                        const rowRect = item.getBoundingClientRect()
                        return {
                            title: title?.textContent ?? '',
                            whiteSpace: title ? getComputedStyle(title).whiteSpace : null,
                            titleLines: title ? Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)) : 0,
                            swatch: swatch ? !window.__qaColor.isTransparent(getComputedStyle(swatch).backgroundColor) : false,
                            group: trailing && trailing !== title ? trailing.textContent : null,
                            height: rowRect.height,
                            bottom: rowRect.bottom,
                        }
                    })
                    return {
                        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                        title: content.querySelector('[data-slot=drawer-title]')?.textContent ?? null,
                        list: list ? { scrollHeight: list.scrollHeight, clientHeight: list.clientHeight, overflowY: getComputedStyle(list).overflowY } : null,
                        rows,
                        closeButton: !!content.querySelector('[data-slot=drawer-close]'),
                        borderX: [getComputedStyle(content).borderLeftWidth, getComputedStyle(content).borderRightWidth],
                    }
                })
                record(id, 'drawer anchored to viewport bottom, inside viewport', near(drawer.rect.bottom, viewport.height, 1) && inViewport(drawer.rect, viewport), fmt(drawer.rect))
                if (width < 640) record(id, 'drawer full width below sm', near(drawer.rect.width, viewport.width, 0.5), fmt(drawer.rect))
                else record(id, 'drawer centered max-w-xl (576) with side lines at sm+', near(drawer.rect.width, 576, 0.5) && near(drawer.rect.left, (viewport.width - 576) / 2, 1) && drawer.borderX.every((value) => value === '1px'), `${fmt(drawer.rect)} borderX=${drawer.borderX}`)
                record(id, 'drawer height <= 85dvh', drawer.rect.height <= viewport.height * 0.85 + 1, `h=${drawer.rect.height.toFixed(1)} max=${(viewport.height * 0.85).toFixed(1)}`)
                record(id, 'drawer title YYYY.MM.DD and close button', /^\d{4}\.\d{2}\.\d{2}$/.test(drawer.title ?? '') && drawer.closeButton, `title=${drawer.title}`)
                record(id, 'drawer rows: swatch on every row, wrapping titles, group names', drawer.rows.length > 0 && drawer.rows.every((row) => row.swatch && row.whiteSpace === 'normal'), drawer.rows.map((row) => `${row.title.slice(0, 14)}|${row.group ?? '-'}|${row.swatch ? 'sw' : 'NO-SW'}|${row.titleLines}l`).join(' ; ').slice(0, 400))
                const scrolls = drawer.list && drawer.list.scrollHeight > drawer.list.clientHeight + 1
                record(id, 'drawer list scrolls inside when long', drawer.list?.overflowY === 'auto', `scrollH=${drawer.list?.scrollHeight} clientH=${drawer.list?.clientHeight} scrolls=${scrolls}`)
                if (scrolls) {
                    const last = await page.evaluate(() => {
                        const content = document.querySelector('[data-slot=drawer-content]')
                        const list = content.querySelector(':scope > .overflow-y-auto')
                        list.scrollTop = list.scrollHeight
                        const items = content.querySelectorAll('[data-slot=item]')
                        return { lastBottom: items[items.length - 1].getBoundingClientRect().bottom, listBottom: list.getBoundingClientRect().bottom }
                    })
                    record(id, 'drawer last row reachable by scrolling', last.lastBottom <= last.listBottom + 1, JSON.stringify(last))
                }
                await page.screenshot({ path: shotPath(`drawer-${width}${height ? `x${height}` : ''}-${theme}`) })
                await page.keyboard.press('Escape')
                await page.waitForTimeout(400)
                const focus = await activeInfo(page)
                record(id, 'drawer closed with Esc, focus back inside grid', (await page.locator(DRAWER).count()) === 0 && focus.insideGrid, JSON.stringify(focus))
                if (busy && width >= 1280 && !height) {
                    const todayMore = page.locator('[data-week-row] button', { hasText: '더보기' }).nth(1)
                    if ((await todayMore.count()) > 0) {
                        await todayMore.click()
                        await page.waitForSelector(DRAWER, { state: 'visible' })
                        await page.waitForTimeout(500)
                        const wrapped = await page.evaluate(() =>
                            [...document.querySelectorAll('[data-slot=drawer-content] [data-slot=item] p')].map((title) => ({ text: title.textContent.slice(0, 16), lines: Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)), overflow: title.scrollWidth - title.clientWidth })),
                        )
                        record(id, 'drawer long title wraps without overflow', wrapped.some((row) => row.lines >= 2) && wrapped.every((row) => row.overflow <= 1), wrapped.map((row) => `${row.text}:${row.lines}`).join(' | '))
                        await page.screenshot({ path: shotPath(`drawer-today-${width}-${theme}`) })
                        await page.keyboard.press('Escape')
                        await page.waitForTimeout(300)
                    }
                }
            })
        }
    },

    drag: async () => {
        for (const [width, theme] of combos([[1280, 'dark'], [768, 'light'], [1920, 'light']])) {
            await withCalendar({ width, theme, label: 'drag' }, async ({ page, id, scope }) => {
                const tokens = await page.evaluate(() => window.__qaColor.tokens())
                const title = '치과 예약'
                const start = await barStartDate(page, title)
                const target = addDays(start, 1)
                const { box } = await barRect(page, title)
                const targetCell = await cellBox(page, target)
                const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
                const to = { x: targetCell.x + targetCell.width / 2, y: targetCell.y + targetCell.height - 12 }
                await page.mouse.move(from.x, from.y)
                await page.mouse.down()
                await page.mouse.move(from.x + 8, from.y, { steps: 3 })
                await page.mouse.move(to.x, to.y, { steps: 12 })
                await page.waitForTimeout(300)
                const during = await page.evaluate((targetDate) => {
                    const C = window.__qaColor
                    const clone = document.querySelector('div.cursor-grabbing.bg-popover')
                    const cloneStyle = clone ? getComputedStyle(clone) : null
                    const over = [...document.querySelectorAll('[role="gridcell"]')].filter((cell) => getComputedStyle(cell).outlineStyle !== 'none')
                    const overStyle = over[0] ? getComputedStyle(over[0]) : null
                    const source = [...document.querySelectorAll('[data-week-row] .pointer-events-auto > [role="button"]')].find((bar) => bar.style.opacity === '0.3')
                    return {
                        clone: clone
                            ? {
                                  shadow: cloneStyle.boxShadow,
                                  border: cloneStyle.borderTopWidth,
                                  borderColor: C.toRgb(cloneStyle.borderTopColor),
                                  bg: C.toRgb(cloneStyle.backgroundColor),
                                  radius: cloneStyle.borderTopLeftRadius,
                                  layers: clone.querySelectorAll(':scope > span[aria-hidden="true"]').length,
                                  tintVisible: !C.isTransparent(getComputedStyle(clone.querySelector(':scope > span[aria-hidden="true"]')).backgroundColor),
                                  text: clone.textContent,
                                  height: clone.getBoundingClientRect().height,
                              }
                            : null,
                        over: over.map((cell) => cell.getAttribute('aria-label')),
                        overStyle: overStyle ? { width: overStyle.outlineWidth, offset: overStyle.outlineOffset, color: C.toRgb(overStyle.outlineColor), bg: C.toRgb(overStyle.backgroundColor) } : null,
                        sourceDimmed: !!source,
                        targetDate,
                    }
                }, target)
                record(id, 'drag clone: popover bg, 1px border, no shadow, 2px radius, tint + strip', !!during.clone && during.clone.shadow === 'none' && during.clone.border === '1px' && rgbDistance(during.clone.bg, tokens.popover) <= 3 && during.clone.radius === '2px' && during.clone.layers === 2 && during.clone.tintVisible && near(during.clone.height, 24, 0.1), JSON.stringify(during.clone))
                record(id, 'drop target cell: 1px signal outline inset', during.over.length === 1 && during.over[0] === target && during.overStyle?.width === '1px' && during.overStyle?.offset === '-1px' && rgbDistance(during.overStyle?.color, tokens.signal) <= 3, JSON.stringify({ over: during.over, style: during.overStyle }))
                record(id, 'source bar dimmed to 0.3 while dragging', during.sourceDimmed)
                await page.screenshot({ path: shotPath(`drag-move-${width}-${theme}`) })
                await page.mouse.up()
                const moved = await waitForRequest(scope, (entry) => entry.method === 'PATCH' && entry.path.startsWith('/api/calendar/events/'))
                const body = moved[0]?.body ?? {}
                record(id, `drag move sends PATCH ${start} -> ${target}`, moved.length === 1 && body.startDate === target && body.endDate === target, JSON.stringify(moved.map((entry) => ({ path: entry.path, body: entry.body }))).slice(0, 300))
                await page.waitForTimeout(600)
                const newStart = await barStartDate(page, title)
                record(id, 'bar redrawn on the new date', newStart === target, `start=${newStart}`)

                const resizeTitle = '독서 모임'
                const resizeStart = await barStartDate(page, resizeTitle)
                const resizeTarget = addDays(resizeStart, 2)
                const resize = await barRect(page, resizeTitle)
                await resize.bar.hover()
                await page.waitForTimeout(200)
                const handle = resize.bar.locator('[aria-label="종료일 조절"]')
                const handleBox = await handle.boundingBox()
                const handleOpacity = await handle.evaluate((element) => getComputedStyle(element).opacity)
                const resizeCell = await cellBox(page, resizeTarget)
                await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
                await page.waitForTimeout(150)
                await page.mouse.down()
                await page.mouse.move(handleBox.x + handleBox.width / 2 + 8, handleBox.y + handleBox.height / 2, { steps: 3 })
                await page.mouse.move(resizeCell.x + resizeCell.width / 2, resizeCell.y + resizeCell.height - 12, { steps: 12 })
                await page.waitForTimeout(300)
                const preview = await page.evaluate(() => {
                    const C = window.__qaColor
                    const element = document.querySelector('[data-week-row] div.border-signal.pointer-events-none')
                    if (!element) return null
                    const style = getComputedStyle(element)
                    const rect = element.getBoundingClientRect()
                    const row = element.closest('[data-week-row]').getBoundingClientRect()
                    const fill = element.firstElementChild
                    return {
                        left: rect.left - row.left,
                        width: rect.width,
                        colWidth: row.width / 7,
                        border: style.borderTopWidth,
                        borderColor: C.toRgb(style.borderTopColor),
                        radius: style.borderTopLeftRadius,
                        fillOpacity: getComputedStyle(fill).opacity,
                        fillVisible: !C.isTransparent(getComputedStyle(fill).backgroundColor),
                    }
                })
                record(id, 'resize handle shows on bar hover', Number(handleOpacity) > 0, `opacity=${handleOpacity}`)
                record(
                    id,
                    'resize preview spans 3 columns with 1px signal border and tint',
                    !!preview && near(preview.width + 2, preview.colWidth * 3, 1) && preview.border === '1px' && rgbDistance(preview.borderColor, tokens.signal) <= 3 && preview.fillVisible && preview.radius === '2px',
                    JSON.stringify(preview),
                )
                await page.screenshot({ path: shotPath(`drag-resize-${width}-${theme}`) })
                await page.mouse.up()
                const resized = await waitForRequest(scope, (entry) => entry.method === 'PATCH' && entry.body && 'endDate' in entry.body && !('startDate' in entry.body))
                const resizeBody = resized[0]?.body ?? {}
                record(id, `resize sends PATCH endDate ${resizeTarget} (exclusive ${addDays(resizeTarget, 1)})`, resized.length === 1 && resizeBody.endDate === addDays(resizeTarget, 1) && resizeBody.isAllDay !== false, JSON.stringify(resized.map((entry) => entry.body)).slice(0, 300))
                await page.waitForTimeout(600)
                const after = await page.locator(BAR, { hasText: resizeTitle }).first().getAttribute('aria-label')
                record(id, 'resized bar redrawn', after?.includes(`${resizeStart} - ${resizeTarget}`), after)
            })
        }
    },

    keyboard: async () => {
        for (const [width, theme] of combos([[1280, 'dark'], [380, 'light']])) {
            await withCalendar({ width, theme, label: 'keyboard' }, async ({ page, id, scope }) => {
                const emptyDate = await findEmptyDate(page)
                const cell = await cellBox(page, emptyDate)
                await page.mouse.click(cell.x + cell.width / 2, cell.y + cell.height - 8)
                await page.waitForTimeout(150)
                record(id, 'click selects date', (await selectedDate(page)) === emptyDate, `selected=${await selectedDate(page)} want=${emptyDate}`)
                const moves = [
                    ['ArrowRight', 1],
                    ['ArrowDown', 7],
                    ['ArrowLeft', -1],
                    ['ArrowUp', -7],
                ]
                let expected = emptyDate
                const trail = []
                let movesOk = true
                for (const [key, delta] of moves) {
                    await page.keyboard.press(key)
                    await page.waitForTimeout(80)
                    expected = addDays(expected, delta)
                    const actual = await selectedDate(page)
                    trail.push(`${key}:${actual}`)
                    if (actual !== expected) movesOk = false
                }
                record(id, 'arrow keys move the selected date', movesOk, trail.join(' '))
                await page.keyboard.press('Enter')
                await page.waitForSelector(DIALOG, { state: 'visible' })
                await page.waitForTimeout(300)
                const startValue = await page.locator('#event-start').inputValue()
                record(id, 'Enter opens the event form on the selected date', startValue === emptyDate, `start=${startValue}`)
                const firstFocus = await page.evaluate(() => ({ id: document.activeElement?.id ?? '', tag: document.activeElement?.tagName.toLowerCase() }))
                record(id, 'form takes first focus (Radix, D-39)', firstFocus.id === 'event-title' || !!(await page.evaluate(() => document.querySelector('[data-slot=dialog-content]')?.contains(document.activeElement))), JSON.stringify(firstFocus))
                await page.locator('#event-title').focus()
                await page.keyboard.type('qa')
                for (const key of ['Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Delete', 'Enter']) await page.keyboard.press(key)
                await page.waitForTimeout(250)
                const afterTyping = { selected: await selectedDate(page), dialog: await page.locator(DIALOG).count(), alert: await page.locator(ALERT).count(), value: await page.locator('#event-title').inputValue() }
                record(id, 'keys typed in the form do not drive the grid (D-10)', afterTyping.selected === emptyDate && afterTyping.dialog === 1 && afterTyping.alert === 0 && afterTyping.value === 'q', JSON.stringify(afterTyping))
                await page.keyboard.press('Escape')
                await page.waitForTimeout(400)
                const afterEsc = await activeInfo(page)
                record(id, 'Esc closes the form, focus back on grid, date kept (D-30)', (await page.locator(DIALOG).count()) === 0 && afterEsc.isGrid && (await selectedDate(page)) === emptyDate, JSON.stringify(afterEsc))

                const title = '독서 모임'
                const { bar, box } = await barRect(page, title)
                await bar.click({ position: { x: Math.min(26, box.width / 2), y: 12 } })
                await page.waitForTimeout(150)
                await page.keyboard.press('Delete')
                await page.waitForSelector(ALERT, { state: 'visible' })
                await page.waitForTimeout(300)
                const alertFocus = await page.evaluate(() => document.querySelector('[data-slot=alert-dialog-content]')?.contains(document.activeElement) ?? false)
                record(id, 'Delete on a selected bar opens the delete confirmation with focus inside', alertFocus)
                await page.keyboard.press('Escape')
                await page.waitForTimeout(400)
                const afterCancel = await activeInfo(page)
                const stillSelected = await bar.evaluate((element) => getComputedStyle(element).outlineStyle === 'solid')
                record(id, 'Esc cancels delete: selection kept, focus back in grid (D-30)', (await page.locator(ALERT).count()) === 0 && stillSelected && afterCancel.insideGrid, JSON.stringify(afterCancel))
                await page.keyboard.press('Delete')
                await page.waitForSelector(ALERT, { state: 'visible' })
                await page.waitForTimeout(250)
                await page.locator(ALERT).getByRole('button', { name: '삭제' }).click()
                const deleted = await waitForRequest(scope, (entry) => entry.method === 'DELETE')
                await page.waitForTimeout(500)
                record(id, 'confirm sends DELETE and removes the bar', deleted.length === 1 && (await page.locator(BAR, { hasText: title }).count()) === 0, JSON.stringify(deleted.map((entry) => entry.path)))
                const afterDelete = await activeInfo(page)
                record(id, 'focus back in grid after delete', afterDelete.insideGrid, JSON.stringify(afterDelete))

                const other = await barRect(page, '치과 예약')
                await other.bar.click({ position: { x: Math.min(26, other.box.width / 2), y: 12 } })
                await page.waitForTimeout(150)
                await page.keyboard.press('Escape')
                await page.waitForTimeout(150)
                const cleared = await other.bar.evaluate((element) => {
                    const style = getComputedStyle(element)
                    const tokens = window.__qaColor.tokens()
                    const color = window.__qaColor.toRgb(style.outlineColor)
                    return { style: style.outlineStyle, isSignal: Math.hypot(color[0] - tokens.signal[0], color[1] - tokens.signal[1], color[2] - tokens.signal[2]) <= 3 }
                })
                record(id, 'Esc clears the bar selection (no signal outline)', cleared.style === 'none' || !cleared.isSignal, JSON.stringify(cleared))
            })
        }
    },

    dblclick: async () => {
        const scenes = [...combos([[1280, 'dark'], [1280, 'light'], [380, 'dark'], [380, 'light']]), ...combos([[1280, 'light']]).map(([width, theme]) => [width, theme, 560])]
        for (const [width, theme, height] of scenes) {
            await withCalendar({ width, theme, height, label: 'dblclick' }, async ({ page, id, scope, viewport }) => {
                const emptyDate = await findEmptyDate(page)
                const cell = await cellBox(page, emptyDate)
                await page.mouse.dblclick(cell.x + cell.width / 2, cell.y + cell.height - 8)
                await page.waitForSelector(DIALOG, { state: 'visible' })
                await page.waitForTimeout(350)
                const form = await page.evaluate(() => {
                    const content = document.querySelector('[data-slot=dialog-content]')
                    const rect = content.getBoundingClientRect()
                    const footer = content.querySelector('[data-slot=dialog-footer]')
                    const buttons = [...footer.querySelectorAll('button')].map((button) => {
                        const box = button.getBoundingClientRect()
                        return { text: button.textContent.trim(), top: box.top, left: box.left, width: box.width, height: box.height }
                    })
                    return {
                        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                        radius: getComputedStyle(content).borderTopLeftRadius,
                        fields: ['event-title', 'event-description', 'event-location', 'event-start', 'event-end', 'event-group'].filter((fieldId) => !!content.querySelector(`#${fieldId}`)),
                        checkbox: !!content.querySelector('[role=checkbox]'),
                        colorRadios: content.querySelectorAll('[role=radiogroup] [role=radio]').length,
                        swatchesVisible: [...content.querySelectorAll('[role=radiogroup] [role=radio]')].every((radio) => !window.__qaColor.isTransparent(getComputedStyle(radio).backgroundColor)),
                        footerWidth: footer.getBoundingClientRect().width,
                        buttons,
                        bodyOverflow: (() => {
                            const body = content.querySelector('.overflow-y-auto')
                            return body ? body.scrollHeight - body.clientHeight : null
                        })(),
                    }
                })
                record(id, 'cell dblclick opens the event form inside the viewport', inViewport(form.rect, viewport) && form.radius === '0px', `${fmt(form.rect)} radius=${form.radius}`)
                record(id, 'form fields, all-day checkbox, 9 color swatches', form.fields.length === 6 && form.checkbox && form.colorRadios === 9 && form.swatchesVisible, JSON.stringify({ fields: form.fields, radios: form.colorRadios, swatches: form.swatchesVisible }))
                const stacked = form.buttons.length === 2 && Math.abs(form.buttons[0].top - form.buttons[1].top) >= form.buttons[0].height
                if (width < 640) record(id, 'form footer buttons stacked below sm', stacked && form.buttons.every((button) => near(button.width, form.footerWidth - 24, 1)), JSON.stringify(form.buttons))
                else record(id, 'form footer buttons in one row at sm+', !stacked, JSON.stringify(form.buttons))
                await page.locator(DIALOG).getByRole('button', { name: '저장' }).click()
                await page.waitForTimeout(250)
                const emptyErrors = await fieldErrors(page, DIALOG)
                record(id, 'D-45 empty title: Korean message under the title, aria-invalid and invalid label', emptyErrors.length === 1 && emptyErrors[0].field === 'event-title' && emptyErrors[0].text === '제목을 입력하세요.' && emptyErrors[0].below && emptyErrors[0].ariaInvalid === 'true' && emptyErrors[0].labelInvalid === 'true', JSON.stringify(emptyErrors))
                await page.screenshot({ path: shotPath(`form-error-${width}${height ? `x${height}` : ''}-${theme}`) })
                await page.locator(DIALOG).getByRole('checkbox').click()
                await page.waitForTimeout(150)
                const timeFields = await page.locator('#event-start-time, #event-end-time').count()
                record(id, 'unchecking all-day shows time fields', timeFields === 2, `timeFields=${timeFields}`)
                await page.locator('#event-title').fill('QA 새 일정')
                await page.locator('#event-group').selectOption('grp-study')
                await page.locator(DIALOG).getByRole('radio', { name: '초록' }).click()
                await page.waitForTimeout(100)
                const formAfter = await page.evaluate(() => {
                    const content = document.querySelector('[data-slot=dialog-content]')
                    const rect = content.getBoundingClientRect()
                    const checked = content.querySelector('[role=radio][data-state=checked]')
                    return { rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }, checkedShadow: checked ? getComputedStyle(checked).boxShadow : null }
                })
                record(id, 'form stays inside viewport with time fields; checked swatch ring', inViewport(formAfter.rect, viewport) && !!formAfter.checkedShadow && formAfter.checkedShadow !== 'none', `${fmt(formAfter.rect)} ring=${formAfter.checkedShadow?.slice(0, 60)}`)
                await page.screenshot({ path: shotPath(`form-filled-${width}${height ? `x${height}` : ''}-${theme}`) })
                const formStart = await page.locator('#event-start').inputValue()
                await page.locator('#event-title').fill('')
                await page.locator('#event-end').fill(addDays(formStart, -1))
                await page.locator(DIALOG).getByRole('button', { name: '저장' }).click()
                await page.waitForTimeout(250)
                const dateErrors = await fieldErrors(page, DIALOG)
                const endDateError = dateErrors.find((error) => error.field === 'event-end')
                record(id, 'D-45 empty title + end date before start: two Korean messages, each under its field', dateErrors.length === 2 && dateErrors.some((error) => error.field === 'event-title' && error.text === '제목을 입력하세요.') && endDateError?.text === '종료일은 시작일과 같거나 이후여야 합니다.' && dateErrors.every((error) => error.below && error.inside && error.ariaInvalid === 'true'), JSON.stringify(dateErrors))
                const formWithErrors = await surfaceRect(page, DIALOG)
                record(id, 'D-45 form with several errors stays inside the viewport', inViewport(formWithErrors, viewport), fmt(formWithErrors))
                await page.screenshot({ path: shotPath(`form-errors-${width}${height ? `x${height}` : ''}-${theme}`) })
                await page.locator('#event-title').fill('QA 새 일정')
                await page.locator('#event-end').fill(formStart)
                await page.locator('#event-start-time').fill('15:00')
                await page.locator('#event-end-time').fill('10:00')
                await page.locator(DIALOG).getByRole('button', { name: '저장' }).click()
                await page.waitForTimeout(250)
                const timeErrors = await fieldErrors(page, DIALOG)
                record(id, 'D-45 end time before start time: Korean message under the end time only', timeErrors.length === 1 && timeErrors[0].field === 'event-end-time' && timeErrors[0].text === '종료 시간은 시작 시간보다 늦어야 합니다.' && timeErrors[0].below && timeErrors[0].inside && timeErrors[0].ariaInvalid === 'true', JSON.stringify(timeErrors))
                const formText = await page.locator(DIALOG).innerText()
                record(id, 'D-45 no English zod message anywhere in the form', !ZOD_ENGLISH.test(formText), formText.replace(/\s+/g, ' ').slice(0, 200))
                const prematurePosts = (await requestsOf(scope)).filter((entry) => entry.method === 'POST' && entry.path.endsWith('/events/create'))
                record(id, 'D-45 invalid saves send no request', prematurePosts.length === 0, `posts=${prematurePosts.length}`)
                await page.screenshot({ path: shotPath(`form-time-error-${width}${height ? `x${height}` : ''}-${theme}`) })
                await page.locator('#event-start-time').fill('09:00')
                await page.locator('#event-end-time').fill('10:00')
                await page.locator(DIALOG).getByRole('button', { name: '저장' }).click()
                const created = await waitForRequest(scope, (entry) => entry.method === 'POST' && entry.path.endsWith('/events/create'))
                const body = created[0]?.body ?? {}
                record(id, 'save sends POST with title, group, color, time', created.length === 1 && body.title === 'QA 새 일정' && body.groupId === 'grp-study' && body.color === 'bg-green-500' && body.isAllDay === false && !!body.startTime, JSON.stringify(body).slice(0, 300))
                await page.waitForTimeout(500)
                const afterSave = await activeInfo(page)
                record(id, 'form closes and focus returns to grid', (await page.locator(DIALOG).count()) === 0 && afterSave.insideGrid, JSON.stringify(afterSave))

                const detailTitle = '설명이 긴 일정'
                const { bar, box } = await barRect(page, detailTitle)
                const pointer = { x: box.x + Math.min(20, box.width / 2), y: box.y + 12 }
                await page.mouse.dblclick(pointer.x, pointer.y)
                await page.waitForSelector(POPOVER, { state: 'visible' })
                await page.waitForTimeout(350)
                const detail = await page.evaluate(() => {
                    const content = document.querySelector('[data-slot=popover-content]')
                    const rect = content.getBoundingClientRect()
                    const body = content.children[1]
                    return {
                        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                        label: content.getAttribute('aria-label'),
                        radius: getComputedStyle(content).borderTopLeftRadius,
                        padding: getComputedStyle(content).paddingTop,
                        lines: [...body.querySelectorAll('p')].map((line) => line.textContent.slice(0, 20)),
                        body: { scrollHeight: body.scrollHeight, clientHeight: body.clientHeight, overflowY: getComputedStyle(body).overflowY },
                        focusInside: content.contains(document.activeElement),
                        swatch: !window.__qaColor.isTransparent(getComputedStyle(content.querySelector('span[aria-hidden="true"]')).backgroundColor),
                    }
                })
                const anchoredBelow = near(detail.rect.top, pointer.y + 8, 2)
                const anchoredAbove = near(detail.rect.bottom, pointer.y - 8, 2)
                record(id, 'bar dblclick opens detail at pointer (8px), inside viewport with 8px margin', (anchoredBelow || anchoredAbove) && inViewport(detail.rect, viewport, 8), `${fmt(detail.rect)} pointer=${pointer.x.toFixed(0)},${pointer.y.toFixed(0)} below=${anchoredBelow} above=${anchoredAbove}`)
                record(id, 'detail: aria-label, radius 0, no outer padding, swatch', detail.label === detailTitle && detail.radius === '0px' && detail.padding === '0px' && detail.swatch, JSON.stringify({ label: detail.label, radius: detail.radius, padding: detail.padding, swatch: detail.swatch }))
                record(id, 'detail body scrolls when long (overflow-y auto)', detail.body.overflowY === 'auto', `lines=${detail.lines.length} scrollH=${detail.body.scrollHeight} clientH=${detail.body.clientHeight}`)
                record(id, 'detail does not take focus (D-38)', !detail.focusInside)
                await page.screenshot({ path: shotPath(`detail-${width}${height ? `x${height}` : ''}-${theme}`) })
                await page.keyboard.press('Delete')
                await page.waitForTimeout(400)
                const afterDelete = { popover: await page.locator(POPOVER).count(), alert: await page.locator(ALERT).count() }
                record(id, 'Delete with detail open: detail closes, confirmation opens (D-38)', afterDelete.popover === 0 && afterDelete.alert === 1, JSON.stringify(afterDelete))
                if (afterDelete.alert === 1) {
                    const alertInfo = await page.evaluate(() => {
                        const content = document.querySelector('[data-slot=alert-dialog-content]')
                        const rect = content.getBoundingClientRect()
                        const buttons = [...content.querySelectorAll('[data-slot=alert-dialog-footer] button')].map((button) => {
                            const box = button.getBoundingClientRect()
                            return { text: button.textContent.trim(), top: box.top, height: box.height, width: box.width }
                        })
                        return { rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }, buttons }
                    })
                    const alertStacked = Math.abs(alertInfo.buttons[0].top - alertInfo.buttons[1].top) >= alertInfo.buttons[0].height
                    record(id, `delete dialog inside viewport, buttons ${width < 640 ? 'stacked' : 'in a row'}`, inViewport(alertInfo.rect, viewport) && (width < 640 ? alertStacked : !alertStacked), `${fmt(alertInfo.rect)} ${JSON.stringify(alertInfo.buttons)}`)
                    await page.screenshot({ path: shotPath(`delete-dialog-${width}-${theme}`) })
                    await page.locator(ALERT).getByRole('button', { name: '취소' }).click()
                    await page.waitForTimeout(400)
                    const focus = await activeInfo(page)
                    record(id, 'cancel returns focus to grid', focus.insideGrid, JSON.stringify(focus))
                }
                const longBar = await barRect(page, '아주 긴 제목')
                await page.mouse.dblclick(longBar.box.x + Math.min(20, longBar.box.width / 2), longBar.box.y + 12)
                await page.waitForSelector(POPOVER, { state: 'visible' })
                await page.waitForTimeout(350)
                const longDetail = await page.evaluate(() => {
                    const content = document.querySelector('[data-slot=popover-content]')
                    const rect = content.getBoundingClientRect()
                    const body = content.children[1]
                    return { rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }, scroll: body.scrollHeight - body.clientHeight, titleOverflow: content.firstElementChild.scrollWidth - content.firstElementChild.clientWidth }
                })
                record(id, 'long detail stays inside viewport, body scrolls, title wraps', inViewport(longDetail.rect, viewport, 8) && longDetail.titleOverflow <= 1, `${fmt(longDetail.rect)} bodyScroll=${longDetail.scroll} titleOverflow=${longDetail.titleOverflow}`)
                await page.screenshot({ path: shotPath(`detail-long-${width}${height ? `x${height}` : ''}-${theme}`) })
                await page.keyboard.press('Escape')
                await page.waitForTimeout(300)
                const afterEsc = await activeInfo(page)
                record(id, 'Esc closes detail, focus in grid', (await page.locator(POPOVER).count()) === 0 && afterEsc.insideGrid, JSON.stringify(afterEsc))
            })
        }
    },

    menu: async () => {
        for (const [width, theme] of combos([[1280, 'dark'], [1280, 'light'], [380, 'dark'], [380, 'light']])) {
            await withCalendar({ width, theme, label: 'menu' }, async ({ page, id, scope, viewport }) => {
                const menuFacts = () =>
                    page.evaluate(() => {
                        const content = document.querySelector('[data-slot=context-menu-content]')
                        if (!content) return null
                        const rect = content.getBoundingClientRect()
                        const items = [...content.querySelectorAll('[role=menuitem]')].map((item) => {
                            const swatch = item.querySelector('span[aria-hidden="true"]')
                            return {
                                text: item.textContent.trim(),
                                height: item.getBoundingClientRect().height,
                                disabled: item.hasAttribute('data-disabled'),
                                tick: !!item.querySelector('svg'),
                                swatch: swatch ? !window.__qaColor.isTransparent(getComputedStyle(swatch).backgroundColor) : null,
                            }
                        })
                        return {
                            rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
                            label: content.querySelector('[data-slot=context-menu-label]')?.textContent ?? null,
                            items,
                            scroll: content.scrollHeight - content.clientHeight,
                        }
                    })
                const title = '러닝 모임'
                const run = await barRect(page, title)
                await run.bar.click({ button: 'right', position: { x: Math.min(26, run.box.width / 2), y: 12 } })
                await page.waitForSelector(MENU, { state: 'visible' })
                await page.waitForTimeout(250)
                const menu = await menuFacts()
                const groupItems = menu.items.filter((item) => item.swatch !== null)
                record(id, 'menu: label, 12 groups + edit + delete', menu.label === '그룹 이동' && groupItems.length === 12 && menu.items.length === 14, `label=${menu.label} items=${menu.items.length}`)
                record(id, 'menu rows 28px', menu.items.every((item) => near(item.height, 28, 0.1)), [...new Set(menu.items.map((item) => item.height))].join(','))
                const current = groupItems.filter((item) => item.disabled)
                record(id, 'current group disabled with tick', current.length === 1 && current[0].tick && current[0].text === '운동', JSON.stringify(current))
                const blank = groupItems.filter((item) => !item.swatch)
                record(id, 'every group swatch visible', blank.length === 0, blank.map((item) => item.text).join(','))
                record(id, 'menu inside viewport (8px)', inViewport(menu.rect, viewport, 8) && menu.scroll <= 0, `${fmt(menu.rect)} scroll=${menu.scroll}`)
                const longName = await page.evaluate(() => {
                    const span = [...document.querySelectorAll('[data-slot=context-menu-content] [role=menuitem] span')].find((node) => node.textContent.length >= 40)
                    if (!span) return null
                    const style = getComputedStyle(span)
                    return { overflow: style.overflow, ellipsis: style.textOverflow, clipped: span.scrollWidth > span.clientWidth, itemOverflow: span.parentElement.scrollWidth - span.parentElement.clientWidth }
                })
                record(id, 'long group name truncated with ellipsis inside the menu row', !!longName && longName.ellipsis === 'ellipsis' && longName.itemOverflow <= 0, JSON.stringify(longName))
                await page.screenshot({ path: shotPath(`menu-${width}-${theme}`) })
                await page.keyboard.press('Escape')
                await page.waitForTimeout(300)
                const afterEsc = await activeInfo(page)
                const cleared = await run.bar.evaluate((element) => getComputedStyle(element).outlineStyle)
                record(id, 'Esc closes menu, clears selection, focus on grid', (await page.locator(MENU).count()) === 0 && afterEsc.isGrid && cleared === 'none', JSON.stringify({ ...afterEsc, outline: cleared }))

                for (const edgeTitle of ['그룹 없는 일정', '다음 달 칸의 일정']) {
                    const edge = await barRect(page, edgeTitle)
                    await edge.bar.click({ button: 'right', position: { x: Math.max(4, edge.box.width - 12), y: 12 } })
                    await page.waitForSelector(MENU, { state: 'visible' })
                    await page.waitForTimeout(250)
                    const edgeMenu = await menuFacts()
                    record(id, `menu at screen edge (${edgeTitle}) inside viewport`, inViewport(edgeMenu.rect, viewport, 8), fmt(edgeMenu.rect))
                    await page.keyboard.press('Escape')
                    await page.waitForTimeout(250)
                }

                const editTarget = await barRect(page, '치과 예약')
                const editPoint = { x: editTarget.box.x + Math.min(26, editTarget.box.width / 2), y: editTarget.box.y + 12 }
                await page.mouse.click(editPoint.x, editPoint.y, { button: 'right' })
                await page.waitForSelector(MENU, { state: 'visible' })
                await page.waitForTimeout(200)
                await page.locator(MENU).getByRole('menuitem', { name: '일정 수정' }).click()
                await page.waitForTimeout(300)
                const opened = await surfaceRect(page, `${POPOVER}[aria-label="일정 수정"]`)
                await page.waitForTimeout(600)
                const stillOpen = await surfaceRect(page, `${POPOVER}[aria-label="일정 수정"]`)
                record(id, 'edit popover opens from menu and stays open', !!opened && !!stillOpen, fmt(stillOpen))
                if (stillOpen) {
                    const anchoredBelow = near(stillOpen.top, editPoint.y + 8, 2)
                    const anchoredAbove = near(stillOpen.bottom, editPoint.y - 8, 2)
                    record(id, 'edit popover at pointer (8px), inside viewport with 8px margin', (anchoredBelow || anchoredAbove) && inViewport(stillOpen, viewport, 8), `${fmt(stillOpen)} pointer=${editPoint.x.toFixed(0)},${editPoint.y.toFixed(0)}`)
                    const edit = await page.evaluate(() => {
                        const content = document.querySelector('[data-slot=popover-content][aria-label="일정 수정"]')
                        const radios = [...content.querySelectorAll('[role=radiogroup]')[0].querySelectorAll('[role=radio]')]
                        const checked = radios.find((radio) => radio.getAttribute('data-state') === 'checked')
                        const footer = content.lastElementChild
                        const buttons = [...footer.querySelectorAll('button')].map((button) => {
                            const box = button.getBoundingClientRect()
                            return { top: box.top, height: box.height, width: box.width }
                        })
                        const body = content.firstElementChild
                        return {
                            focusId: document.activeElement?.id ?? '',
                            groupRadios: radios.length,
                            blankSwatches: radios.filter((radio) => window.__qaColor.isTransparent(getComputedStyle(radio).backgroundColor)).map((radio) => radio.getAttribute('aria-label')),
                            checked: checked?.getAttribute('aria-label') ?? null,
                            checkedRing: checked ? getComputedStyle(checked).boxShadow : null,
                            buttons,
                            footerWidth: footer.getBoundingClientRect().width,
                            bodyScroll: body.scrollHeight - body.clientHeight,
                            swatchRows: [...content.querySelectorAll('[role=radiogroup]')].map((group) => new Set([...group.querySelectorAll('[role=radio]')].map((radio) => Math.round(radio.getBoundingClientRect().top))).size),
                            swatchCounts: [...content.querySelectorAll('[role=radiogroup]')].map((group) => group.querySelectorAll('[role=radio]').length),
                        }
                    })
                    record(id, 'edit: 9 colors on one row, 12 groups on at most two rows', edit.swatchRows[1] === 1 && edit.swatchRows[0] <= 2, `rows=${edit.swatchRows.join('/')} counts=${edit.swatchCounts.join('/')}`)
                    record(id, 'edit: title focused, 12 group radios with swatches, current checked with ring', edit.focusId === 'edit-title' && edit.groupRadios === 12 && edit.blankSwatches.length === 0 && edit.checked === '개인' && !!edit.checkedRing && edit.checkedRing !== 'none', JSON.stringify({ ...edit, buttons: undefined }))
                    const stacked = edit.buttons.length === 2 && Math.abs(edit.buttons[0].top - edit.buttons[1].top) >= edit.buttons[0].height
                    record(id, `edit footer ${width < 640 ? 'stacked' : 'in a row'}`, width < 640 ? stacked : !stacked, JSON.stringify(edit.buttons))
                    await page.screenshot({ path: shotPath(`edit-${width}-${theme}`) })
                    for (const key of ['End', 'Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Delete']) await page.keyboard.press(key)
                    await page.waitForTimeout(250)
                    const afterKeys = { popover: !!(await surfaceRect(page, `${POPOVER}[aria-label="일정 수정"]`)), alert: await page.locator(ALERT).count(), value: await page.locator('#edit-title').inputValue() }
                    record(id, 'keys in edit title do not drive the grid (D-10)', afterKeys.popover && afterKeys.alert === 0 && afterKeys.value === '치과 예', JSON.stringify(afterKeys))
                    const EDIT = `${POPOVER}[aria-label="일정 수정"]`
                    const originalEnd = await page.locator('#edit-end').inputValue()
                    await page.locator('#edit-title').fill('')
                    await page.locator('#edit-end').fill(addDays(originalEnd, -1))
                    await page.locator(POPOVER).getByRole('button', { name: '저장' }).click()
                    await page.waitForTimeout(300)
                    const editErrors = await fieldErrors(page, EDIT)
                    record(id, 'D-45 edit popover: Korean messages under the title and the end date', editErrors.length === 2 && editErrors.some((error) => error.field === 'edit-title' && error.text === '제목을 입력하세요.') && editErrors.some((error) => error.field === 'edit-end' && error.text === '종료일은 시작일과 같거나 이후여야 합니다.') && editErrors.every((error) => error.below && error.inside && error.ariaInvalid === 'true'), JSON.stringify(editErrors))
                    const editText = await page.locator(EDIT).innerText()
                    record(id, 'D-45 no English zod message in the edit popover', !ZOD_ENGLISH.test(editText), editText.replace(/\s+/g, ' ').slice(0, 160))
                    const editWithErrors = await surfaceRect(page, EDIT)
                    const editBody = await page.evaluate((target) => {
                        const body = document.querySelector(target)?.firstElementChild
                        return body ? { overflowY: getComputedStyle(body).overflowY, scroll: body.scrollHeight - body.clientHeight } : null
                    }, EDIT)
                    record(id, 'D-45 edit popover with errors stays inside the viewport (8px); body scrolls when taller', !!editWithErrors && inViewport(editWithErrors, viewport, 8) && (!!editBody && (editBody.scroll <= 0 || editBody.overflowY === 'auto')), `${fmt(editWithErrors)} body=${JSON.stringify(editBody)}`)
                    const prematurePatches = (await requestsOf(scope)).filter((entry) => entry.method === 'PATCH')
                    record(id, 'D-45 invalid edit sends no PATCH', prematurePatches.length === 0, `patches=${prematurePatches.length}`)
                    await page.screenshot({ path: shotPath(`edit-errors-${width}-${theme}`) })
                    await page.locator('#edit-end').fill(originalEnd)
                    await page.locator('#edit-title').fill('치과 예약 수정')
                    await page.locator(POPOVER).getByRole('button', { name: '저장' }).click()
                    const patched = await waitForRequest(scope, (entry) => entry.method === 'PATCH' && entry.body?.title === '치과 예약 수정')
                    record(id, 'edit save sends PATCH with title and isAllDay', patched.length === 1 && patched[0].body.isAllDay === false, JSON.stringify(patched.map((entry) => entry.body)).slice(0, 300))
                    await page.waitForTimeout(400)
                    const afterSave = await activeInfo(page)
                    record(id, 'edit closes, focus on grid', !(await surfaceRect(page, POPOVER)) && afterSave.isGrid, JSON.stringify(afterSave))
                }

                const moveTarget = await barRect(page, '취소된 일정')
                await moveTarget.bar.click({ button: 'right', position: { x: Math.min(26, moveTarget.box.width / 2), y: 12 } })
                await page.waitForSelector(MENU, { state: 'visible' })
                await page.waitForTimeout(200)
                await page.locator(MENU).getByRole('menuitem', { name: '공부' }).click()
                const moved = await waitForRequest(scope, (entry) => entry.method === 'PATCH' && entry.body?.groupId === 'grp-study')
                record(id, 'move to group sends PATCH groupId', moved.length === 1, JSON.stringify(moved.map((entry) => entry.body)).slice(0, 200))
                await page.waitForTimeout(400)
                const afterMove = await activeInfo(page)
                record(id, 'focus on grid after group move', afterMove.isGrid, JSON.stringify(afterMove))

                const deleteTarget = await barRect(page, '미정 일정')
                await deleteTarget.bar.click({ button: 'right', position: { x: Math.min(26, deleteTarget.box.width / 2), y: 12 } })
                await page.waitForSelector(MENU, { state: 'visible' })
                await page.waitForTimeout(200)
                const clickedAt = Date.now()
                await page.locator(MENU).getByRole('menuitem', { name: '일정 삭제' }).click()
                await page.waitForSelector(ALERT, { state: 'visible', timeout: 3000 }).catch(() => {})
                const elapsed = Date.now() - clickedAt
                const alertOpen = (await page.locator(ALERT).count()) === 1
                record(id, 'menu delete opens confirmation after the menu closes', alertOpen && (await page.locator(MENU).count()) === 0, `elapsed=${elapsed}ms`)
                if (alertOpen) {
                    await page.waitForTimeout(250)
                    await page.locator(ALERT).getByRole('button', { name: '삭제' }).click()
                    const deleted = await waitForRequest(scope, (entry) => entry.method === 'DELETE')
                    await page.waitForTimeout(500)
                    record(id, 'confirm sends DELETE, bar removed', deleted.length === 1 && (await page.locator(BAR, { hasText: '미정 일정' }).count()) === 0, JSON.stringify(deleted.map((entry) => entry.path)))
                    const afterDelete = await activeInfo(page)
                    record(id, 'focus on grid after menu delete', afterDelete.insideGrid, JSON.stringify(afterDelete))
                }
            })
        }
    },

    aiNarrow: async () => {
        for (const [width, theme] of combos([[1024, 'dark'], [1280, 'light']])) {
            await withCalendar({ width, theme, label: 'ai' }, async ({ page, id }) => {
                await mouseAway(page)
                const before = await gridFacts(page)
                await openAiPanel(page)
                await mouseAway(page)
                const facts = await gridFacts(page)
                const colBefore = before.rows[0].rect.width / 7
                const colWidth = facts.rows[0].rect.width / 7
                const inSheet = await page.evaluate(() => !!document.querySelector('[data-slot=sheet-content] aside[aria-label="AI 어시스턴트"]'))
                record(id, 'grid with AI panel open', null, `grid=${facts.grid.width.toFixed(0)} col=${colWidth.toFixed(1)} more=${facts.more.map((button) => button.text).join('|')}`)
                if (width < AI_INLINE_MIN_WIDTH) record(id, 'D-42 below 1280: AI is a sheet and the grid keeps its column width', inSheet && near(colWidth, colBefore, 0.5) && near(facts.grid.width, before.grid.width, 0.5), `inSheet=${inSheet} col=${colBefore.toFixed(1)}->${colWidth.toFixed(1)} grid=${before.grid.width.toFixed(1)}->${facts.grid.width.toFixed(1)}`)
                else record(id, 'D-42 at 1280: AI inline and the grid narrows by the 400px panel', !inSheet && near(before.grid.width - facts.grid.width, 400, 1.5), `inSheet=${inSheet} grid=${before.grid.width.toFixed(1)}->${facts.grid.width.toFixed(1)}`)
                record(id, 'grid fills main with AI open', near(facts.grid.right, facts.main.right, 0.5) && near(facts.grid.left, facts.main.left, 0.5), `grid ${fmt(facts.grid)} main ${fmt(facts.main)}`)
                await page.screenshot({ path: shotPath(`ai-open-${width}-${theme}`) })
            })
        }
    },
}

const ZOD_ENGLISH = /Too small|Too big|Invalid (input|string|date)|expected|String must|must be|Start date must|Start time must|Required/i

const fieldErrors = (page, surface) =>
    page.evaluate((target) => {
        const content = document.querySelector(target)
        if (!content) return []
        const contentRect = content.getBoundingClientRect()
        return [...content.querySelectorAll('[data-slot=field-error]')]
            .filter((element) => element.textContent.trim())
            .map((element) => {
                const control = element.closest('[data-slot=field]')?.querySelector('input, textarea, select')
                const controlRect = control?.getBoundingClientRect()
                const rect = element.getBoundingClientRect()
                return {
                    text: element.textContent.trim(),
                    field: control?.id ?? null,
                    below: !!controlRect && rect.top >= controlRect.bottom - 0.5,
                    ariaInvalid: control?.getAttribute('aria-invalid') ?? null,
                    labelInvalid: control ? content.querySelector(`label[for="${control.id}"]`)?.getAttribute('data-invalid') ?? null : null,
                    inside: rect.left >= contentRect.left - 0.5 && rect.right <= contentRect.right + 0.5,
                    lines: Math.round(rect.height / parseFloat(getComputedStyle(element).lineHeight || '16')),
                }
            })
    }, surface)

const findEmptyDate = (page) =>
    page.evaluate(() => {
        const rows = [...document.querySelectorAll('[data-week-row]')]
        const bars = [...document.querySelectorAll('[data-week-row] .pointer-events-auto > [role="button"], [data-week-row] button')].map((element) => element.getBoundingClientRect())
        const pad = (value) => String(value).padStart(2, '0')
        const now = new Date()
        const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
        const month = rows[1].querySelector('[role="gridcell"]').getAttribute('aria-label').slice(0, 7)
        for (const row of rows.slice(1, 4)) {
            for (const cell of [...row.querySelectorAll(':scope > [role="gridcell"]')].slice(1, 6)) {
                const date = cell.getAttribute('aria-label')
                if (date.slice(0, 7) !== month || date === today) continue
                const rect = cell.getBoundingClientRect()
                const hit = bars.some((bar) => bar.right > rect.left + 1 && bar.left < rect.right - 1 && bar.bottom > rect.top && bar.top < rect.bottom)
                if (!hit) return date
            }
        }
        return null
    })

await runChecks(CHECKS, { only, recorder })
await browser.close()
