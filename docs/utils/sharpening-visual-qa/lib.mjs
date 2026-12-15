import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

export const BASE = process.env.QA_BASE ?? 'http://localhost:3987'
export const MOCK = process.env.QA_MOCK ?? 'http://localhost:3988'
export const SHOTS = new URL('./shots/', import.meta.url).pathname
mkdirSync(SHOTS, { recursive: true })

export const VIEWPORTS = {
    380: { width: 380, height: 800 },
    768: { width: 768, height: 1024 },
    1024: { width: 1024, height: 768 },
    1280: { width: 1280, height: 800 },
    1920: { width: 1920, height: 1080 },
}
export const WIDTHS = Object.keys(VIEWPORTS).map(Number)
export const THEMES = ['dark', 'light']
export const SIDEBAR_MIN_WIDTH = 768
export const AI_INLINE_MIN_WIDTH = 1280
export const AI_SHEET_MAX_WIDTH = 448
export const aiSheetWidth = (width) => (width < 640 ? width : AI_SHEET_MAX_WIDTH)
export const isSidebarVisible = (width) => width >= SIDEBAR_MIN_WIDTH
export const isAiInline = (width) => width >= AI_INLINE_MIN_WIDTH

export const SELECTORS = {
    header: "header[data-sticky-chrome='header']",
    headerTitle: 'header h1',
    headerButtons: "header[data-sticky-chrome='header'] button",
    sidebarOpen: 'button[aria-label="사이드바 열기"]',
    aiToggle: 'button[aria-label="AI 어시스턴트"]',
    todayButton: "header[data-sticky-chrome='header'] button[aria-label=\"오늘\"]",
    prevMonth: "header[data-sticky-chrome='header'] button[aria-label=\"이전 달\"]",
    nextMonth: "header[data-sticky-chrome='header'] button[aria-label=\"다음 달\"]",
    main: 'main',
    grid: '[role="grid"]',
    weekdayRow: '[role="grid"] > [role="row"]:has(> [role="columnheader"])',
    weekdayCell: '[role="columnheader"]',
    weekRow: '[data-week-row]',
    cell: '[role="gridcell"]',
    eventBar: '[data-week-row] .pointer-events-auto > [role="button"]',
    eventLayer: '[data-week-row] .pointer-events-none.absolute',
    resizeHandle: '[data-week-row] [role="button"][aria-label$="조절"]',
    moreButton: '[data-week-row] button:has(> span.truncate)',
    sidebar: 'div.w-rail',
    miniCalendar: 'div.w-rail > div:first-child',
    groupList: 'div.w-rail > div:nth-child(2)',
    exportArea: 'div.w-rail > div:nth-child(3)',
    groupRow: '[role="checkbox"][data-group-id]',
    sheetContent: '[data-slot=sheet-content]',
    sheetOverlay: '[data-slot=sheet-overlay]',
    aiPanel: 'aside[aria-label="AI 어시스턴트"]',
    aiInput: 'textarea[aria-label="일정에 대해 물어보세요"]',
}

export const OVERLAY_SELECTOR = [
    '[data-radix-popper-content-wrapper]',
    '[role=dialog]',
    '[role=alertdialog]',
    '[role=tooltip]',
    '[role=menu]',
    '[role=listbox]',
    '[data-sonner-toaster]',
    '[data-slot=tooltip-content]',
    '[data-slot=sheet-content]',
    '[data-slot=sheet-overlay]',
    '[data-slot=dialog-content]',
    '[data-slot=dialog-overlay]',
    '[data-slot=alert-dialog-content]',
    '[data-slot=popover-content]',
    '[data-slot=dropdown-menu-content]',
    '[data-slot=context-menu-content]',
].join(',')
export const DEV_CHROME_SELECTOR = 'nextjs-portal,.tsqd-parent-container,[data-nextjs-toast],[data-next-badge-root]'

const HIDE_DEV_CHROME_CSS = `${DEV_CHROME_SELECTOR}{display:none!important}`

export const launch = async () => chromium.launch({ headless: true })

/**
 * Opens an isolated browser context for the Calendar app.
 * - Every request whose host is not localhost is aborted and recorded in context.qa.blocked.
 * - mock_session / mock_scope cookies are set (scope isolates mock write state per context).
 * - theme is written to next-themes' localStorage key ('theme') before any page script runs.
 * - failedRequests / badResponses collect localhost requests that failed or returned >= 400.
 */
export const openContext = async (
    browser,
    { width = 1280, height, theme = 'dark', coarse = false, cookies = {}, session = 'user', storage = {}, scope = randomUUID(), deviceScaleFactor = 1, hideDevChrome = true, reducedMotion } = {},
) => {
    const viewport = { ...(VIEWPORTS[width] ?? { width, height: 800 }), ...(height ? { height } : {}) }
    const context = await browser.newContext({
        viewport,
        colorScheme: theme === 'light' ? 'light' : 'dark',
        hasTouch: coarse,
        isMobile: false,
        deviceScaleFactor,
        locale: 'ko-KR',
        timezoneId: 'Asia/Seoul',
        serviceWorkers: 'block',
        ...(reducedMotion ? { reducedMotion } : {}),
    })
    context.qa = { scope, blocked: [], apiRequests: [], failedRequests: [], badResponses: [], theme, width }
    const cookieEntries = Object.entries({ ...(session ? { mock_session: session } : {}), mock_scope: scope, ...cookies }).filter(([, value]) => value !== undefined && value !== null)
    await context.addCookies(cookieEntries.map(([name, value]) => ({ name, value: String(value), domain: 'localhost', path: '/' })))
    await context.addInitScript(
        ({ themeValue, entries, css }) => {
            if (window !== window.top) return
            try {
                if (themeValue) window.localStorage.setItem('theme', themeValue)
                for (const [key, value] of entries) window.localStorage.setItem(key, value)
            } catch {}
            if (css) {
                const inject = () => {
                    if (document.getElementById('qa-hide-dev-chrome')) return
                    const style = document.createElement('style')
                    style.id = 'qa-hide-dev-chrome'
                    style.textContent = css
                    document.documentElement.appendChild(style)
                }
                if (document.documentElement) inject()
                document.addEventListener('DOMContentLoaded', inject)
            }
        },
        { themeValue: theme, entries: Object.entries(storage), css: hideDevChrome ? HIDE_DEV_CHROME_CSS : '' },
    )
    await context.route('**/*', async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue()
        if (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]') {
            if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__mock/')) context.qa.apiRequests.push({ method: request.method(), host: url.host, path: url.pathname })
            return route.continue()
        }
        context.qa.blocked.push({ host: url.host, path: url.pathname.slice(0, 80), type: request.resourceType() })
        return route.abort('blockedbyclient')
    })
    context.on('requestfailed', (request) => {
        const failure = request.failure()?.errorText ?? ''
        if (failure.includes('ERR_ABORTED') || failure.includes('BLOCKED_BY_CLIENT')) return
        context.qa.failedRequests.push({ method: request.method(), url: request.url().slice(0, 140), error: failure })
    })
    context.on('response', (response) => {
        if (response.status() < 400) return
        const url = new URL(response.url())
        if (url.hostname !== 'localhost') return
        context.qa.badResponses.push({ status: response.status(), method: response.request().method(), url: `${url.host}${url.pathname}${url.search}`.slice(0, 140) })
    })
    return context
}

const IGNORED_CONSOLE = [/net::ERR_BLOCKED_BY_CLIENT/, /net::ERR_FAILED/, /Download the React DevTools/, /\[HMR\]/, /\[Fast Refresh\]/, /Service Worker registration blocked by Playwright/, /is rendering with server caches disabled/]
const HYDRATION_PATTERN = /hydrat|did not match|server rendered HTML|Text content does not match/i

/** Collects console errors/warnings and page errors. allowStatus: HTTP statuses expected by the screen (e.g. [500]). */
export const attachConsole = (page, { allowStatus = [] } = {}) => {
    const messages = []
    page.on('console', (message) => {
        const type = message.type()
        if (type !== 'error' && type !== 'warning') return
        const text = message.text()
        if (IGNORED_CONSOLE.some((pattern) => pattern.test(text))) return
        if (allowStatus.some((status) => text.includes(`status of ${status}`))) return
        messages.push({ type, text: text.slice(0, 500), location: message.location()?.url?.slice(0, 120) ?? '' })
    })
    page.on('pageerror', (error) => messages.push({ type: 'pageerror', text: String(error).slice(0, 500), location: '' }))
    return messages
}
export const consoleErrors = (messages) => messages.filter((message) => message.type !== 'warning')
export const hydrationWarnings = (messages) => messages.filter((message) => HYDRATION_PATTERN.test(message.text))

export const settle = async (page, extra = 300, networkTimeout = 8000) => {
    await page.waitForLoadState('networkidle', { timeout: networkTimeout }).catch(() => {})
    await page.waitForTimeout(extra)
}

/** Waits until next-themes applied the theme and React hydrated (an effect-driven attribute / interactive element), then settles. */
export const waitForApp = async (page, { ready, timeout = 30000, extra = 400, networkTimeout = 8000 } = {}) => {
    await page.waitForLoadState('domcontentloaded')
    await page.waitForFunction(() => !!document.documentElement.dataset.theme, null, { timeout }).catch(() => {})
    await page
        .waitForFunction(
            () => Object.keys(document).some((key) => key.startsWith('__reactContainer')) || Object.keys(document.body).some((key) => key.startsWith('__reactFiber')),
            null,
            { timeout },
        )
        .catch(() => {})
    const isReady = ready ? await page.waitForSelector(ready, { state: 'visible', timeout }).then(() => true).catch(() => false) : true
    await settle(page, extra, networkTimeout)
    return isReady
}

/** Opens a catalog screen (see screens.mjs) in a fresh page: navigates, waits, runs prepare. Returns { response, isReady, prepareError }. */
export const openScreen = async (page, screen) => {
    const response = await page.goto(`${BASE}${screen.path}`, { waitUntil: 'domcontentloaded', timeout: 90000 })
    const isReady = await waitForApp(page, { ready: screen.ready, timeout: screen.readyTimeout ?? 30000, extra: screen.settleMs ?? 400, networkTimeout: screen.networkTimeout ?? 8000 })
    let prepareError = null
    if (screen.prepare) {
        try {
            await screen.prepare(page)
            await settle(page, 200, screen.networkTimeout ?? 5000)
        } catch (error) {
            prepareError = String(error).split('\n')[0].slice(0, 300)
        }
    }
    return { response, isReady, prepareError }
}

export const contextOptionsFor = (screen, { width, theme, coarse = false, extraCookies = {} } = {}) => ({
    width,
    theme,
    coarse,
    session: screen.session === undefined ? 'user' : screen.session,
    cookies: { ...(screen.cookies ?? {}), ...extraCookies },
    storage: screen.storage ?? {},
})

export const gotoApp = async (page, path, options = {}) => {
    const response = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: options.timeout ?? 60000 })
    await waitForApp(page, options)
    return response
}

/**
 * Opens /calendar (session + scope cookies come from openContext) and waits for the grid, the 42 date cells and at least one event bar.
 * Throws when the calendar is not drawn, so a blank screen never passes silently. allowEmpty: skip the event bar wait (empty-state screens).
 */
export const gotoCalendar = async (page, { timeout = 60000, extra = 500, allowEmpty = false } = {}) => {
    const response = await page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded', timeout })
    const drawn = await page
        .waitForFunction(
            ({ grid, cell, bar, needBar }) => document.querySelectorAll(grid).length > 0 && document.querySelectorAll(cell).length >= 28 && (!needBar || document.querySelectorAll(bar).length > 0),
            { grid: SELECTORS.grid, cell: SELECTORS.cell, bar: SELECTORS.eventBar, needBar: !allowEmpty },
            { timeout },
        )
        .then(() => true)
        .catch(() => false)
    await waitForApp(page, { timeout, extra })
    if (!drawn) throw new Error(`calendar not drawn: url=${new URL(page.url()).pathname} facts=${JSON.stringify(await calendarFacts(page))}`)
    return response
}

/** DOM facts about a drawn calendar: bars, group rows, "+N more" buttons, cells, header. */
export const calendarFacts = async (page) =>
    page.evaluate((selectors) => {
        const visible = (element) => {
            const rect = element.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0
        }
        const bars = [...document.querySelectorAll(selectors.eventBar)]
        const more = [...document.querySelectorAll('[data-week-row] button')].filter((button) => /더보기/.test(button.textContent ?? ''))
        return {
            url: location.pathname,
            gridRendered: !!document.querySelector(selectors.grid),
            cells: document.querySelectorAll(selectors.cell).length,
            eventBars: bars.length,
            eventBarsVisible: bars.filter(visible).length,
            moreButtons: more.length,
            moreLabels: more.slice(0, 6).map((button) => (button.textContent ?? '').trim()),
            groupRows: document.querySelectorAll(selectors.groupRow).length,
            groupRowsVisible: [...document.querySelectorAll(selectors.groupRow)].filter(visible).length,
            hasAiToggle: !!document.querySelector(selectors.aiToggle),
            hasAiPanel: !!document.querySelector(selectors.aiPanel),
            title: document.querySelector('header h1')?.textContent ?? null,
        }
    }, SELECTORS)

/** Opens the AI assistant: the header toggle, then waits for the textarea (inline aside at >= 1280 (D-42), Sheet below). */
export const openAiPanel = async (page) => {
    await page.locator(SELECTORS.aiToggle).first().click()
    await page.waitForSelector(SELECTORS.aiInput, { state: 'visible', timeout: 20000 })
    await page.waitForTimeout(600)
}

/** Opens the left navigation: inline at >= 768 (nothing to do), the Sheet below (header button). Returns the container selector. */
export const openSidebar = async (page) => {
    if (await page.locator(SELECTORS.sidebar).first().isVisible()) return SELECTORS.sidebar
    await page.locator(SELECTORS.sidebarOpen).first().click()
    await page.waitForSelector(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}`, { state: 'visible', timeout: 10000 })
    await page.waitForTimeout(500)
    return SELECTORS.sheetContent
}

/** Locator for the event bar whose aria-label contains the text (first match). */
export const eventBarByTitle = (page, title) => page.locator(SELECTORS.eventBar, { hasText: title }).first()

/** Locator for a date cell by ISO date (aria-label is YYYY-MM-DD). */
export const dateCell = (page, isoDate) => page.locator(`[role="gridcell"][aria-label="${isoDate}"]`)

/** Switches the theme at runtime the way next-themes does (localStorage key 'theme' + storage event), then waits for the html data-theme. */
export const setTheme = async (page, theme) => {
    await page.evaluate((next) => {
        localStorage.setItem('theme', next)
        window.dispatchEvent(new StorageEvent('storage', { key: 'theme', newValue: next, storageArea: localStorage }))
    }, theme)
    await page.waitForFunction((next) => document.documentElement.dataset.theme === next && document.documentElement.classList.contains(next), theme, { timeout: 5000 })
    await page.waitForTimeout(250)
    return readTheme(page)
}

export const readTheme = async (page) =>
    page.evaluate(() => ({
        className: document.documentElement.className,
        dataTheme: document.documentElement.dataset.theme ?? null,
        colorScheme: getComputedStyle(document.documentElement).colorScheme,
        background: getComputedStyle(document.body).backgroundColor,
    }))

/** documentElement.scrollWidth - clientWidth (0 = no horizontal overflow). */
export const docOverflow = async (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** Rects and computed styles of every element matching selector (up to limit). */
export const rectsOf = async (page, selector, limit = 200) =>
    page.evaluate(
        ([target, max]) =>
            [...document.querySelectorAll(target)].slice(0, max).map((element) => {
                const rect = element.getBoundingClientRect()
                return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom, label: element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 30) }
            }),
        [selector, limit],
    )

/** Floating surfaces (OVERLAY_SELECTOR, visible only) with rects and whether each lies fully inside the viewport. */
export const surfacesInViewport = async (page, { selector = OVERLAY_SELECTOR, tolerance = 0.5 } = {}) =>
    page.evaluate(
        ({ target, tol, dev }) => {
            const root = document.documentElement
            const viewport = { width: root.clientWidth, height: window.innerHeight }
            return [...document.querySelectorAll(target)]
                .filter((element) => !element.closest(dev))
                .map((element) => {
                    const rect = element.getBoundingClientRect()
                    const style = getComputedStyle(element)
                    return { element, rect, style }
                })
                .filter(({ rect, style }) => rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none')
                .map(({ element, rect }) => ({
                    name: `${element.tagName.toLowerCase()}${element.getAttribute('data-slot') ? `[${element.getAttribute('data-slot')}]` : ''}${element.getAttribute('role') ? `[role=${element.getAttribute('role')}]` : ''}`,
                    left: rect.left,
                    top: rect.top,
                    right: rect.right,
                    bottom: rect.bottom,
                    width: rect.width,
                    height: rect.height,
                    isInside: rect.left >= -tol && rect.top >= -tol && rect.right <= viewport.width + tol && rect.bottom <= viewport.height + tol,
                    viewport,
                }))
        },
        { target: selector, tol: tolerance, dev: DEV_CHROME_SELECTOR },
    )

/** One-shot QA summary for a page/context: console errors, hydration warnings, Radix warnings, failed and >= 400 requests, external blocks. */
export const collectQa = (context, messages) => ({
    consoleErrors: consoleErrors(messages).map((item) => item.text),
    hydration: hydrationWarnings(messages).map((item) => item.text),
    radix: messages.filter((item) => /radix|DialogContent|DialogTitle|aria-describedby|Description/i.test(item.text)).map((item) => item.text),
    failedRequests: context.qa.failedRequests,
    badResponses: context.qa.badResponses,
    blockedExternal: [...new Set(context.qa.blocked.map((item) => item.host))],
})

export const screenshot = async (page, screen, width, theme, suffix = '') => {
    const file = `${SHOTS}${screen}-${width}-${theme}${suffix ? `-${suffix}` : ''}.png`
    await page.screenshot({ path: file })
    return file
}

export const heightOf = async (page, selector) => page.evaluate((target) => document.querySelector(target)?.getBoundingClientRect().height ?? null, selector)

export const rectOf = async (page, selector) =>
    page.evaluate((target) => {
        const rect = document.querySelector(target)?.getBoundingClientRect()
        return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom } : null
    }, selector)

/** Computed style values of the first element matching selector. */
export const styleOf = async (page, selector, properties) =>
    page.evaluate(
        ([target, props]) => {
            const element = document.querySelector(target)
            if (!element) return null
            const style = getComputedStyle(element)
            return Object.fromEntries(props.map((property) => [property, style.getPropertyValue(property)]))
        },
        [selector, properties],
    )

/** Focus an element (after a Tab press so :focus-visible applies) and count visible focus lines (outline, ring box-shadow, ring-colored border). */
export const focusLines = async (page, selector, index = 0) => {
    await page.keyboard.press('Tab').catch(() => {})
    const found = await page.evaluate(
        ([target, nth]) => {
            const element = document.querySelectorAll(target)[nth]
            if (!element) return false
            element.focus()
            return true
        },
        [selector, index],
    )
    if (!found) return null
    await page.waitForTimeout(220)
    return page.evaluate(
        ([target, nth]) => {
            const element = document.querySelectorAll(target)[nth]
            const style = getComputedStyle(element)
            const probe = document.createElement('span')
            probe.style.color = 'var(--sp-ring)'
            document.body.appendChild(probe)
            const ring = getComputedStyle(probe).color
            probe.remove()
            const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0 ? `${style.outlineWidth} ${style.outlineStyle} offset ${style.outlineOffset}` : null
            const shadow = style.boxShadow.replace(/rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?/g, '').replace(/oklab\([^)]*\/ 0\) 0px 0px 0px 0px(, )?/g, '').trim()
            const ringShadow = shadow && shadow !== 'none' ? shadow.slice(0, 80) : null
            const borderWidths = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].map(parseFloat)
            const borderRing = borderWidths.some((width) => width > 0) && [style.borderTopColor, style.borderBottomColor].includes(ring) ? 'border-ring' : null
            return {
                focused: document.activeElement === element,
                visible: element.matches(':focus-visible'),
                outline,
                ringShadow,
                borderRing,
                lines: [outline, ringShadow, borderRing].filter(Boolean).length,
                label: element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 30),
            }
        },
        [selector, index],
    )
}

/** Tabs through the page and returns focus-line info for the first `count` focus stops. */
export const focusWalk = async (page, count = 12) => {
    const stops = []
    await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        window.getSelection()?.removeAllRanges()
    })
    for (let step = 0; step < count; step += 1) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(120)
        const info = await page.evaluate(() => {
            const element = document.activeElement
            if (!element || element === document.body) return null
            const style = getComputedStyle(element)
            const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
            const shadow = style.boxShadow !== 'none' && !/^(rgba\(0, 0, 0, 0\)|oklab\([^)]*\/ 0\)) 0px 0px 0px 0px$/.test(style.boxShadow)
            const tag = element.tagName.toLowerCase()
            return { tag, label: (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 30), lines: [outline, shadow].filter(Boolean).length, visible: element.matches(':focus-visible') }
        })
        if (info) stops.push(info)
    }
    return stops
}

/** In-page layout audit: overflow, radius, weight, shadow, double borders, row heights, bright surfaces. */
export const measure = async (page) =>
    page.evaluate(
        ({ overlaySelector, devSelector }) => {
            const describe = (element) => {
                const slot = element.getAttribute('data-slot')
                const label = element.getAttribute('aria-label')
                const classes = (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).slice(0, 6).join('.')
                const text = (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 24)
                return `${element.tagName.toLowerCase()}${slot ? `[slot=${slot}]` : ''}${label ? `[aria=${label}]` : ''}${classes ? `.${classes}` : ''} "${text}"`
            }
            const isOverlay = (element) => !!element.closest(overlaySelector)
            const isDev = (element) => !!element.closest(devSelector)
            const clipRect = (element) => {
                const rect = element.getBoundingClientRect()
                const box = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
                let parent = element.parentElement
                while (parent) {
                    const style = getComputedStyle(parent)
                    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
                        const parentRect = parent.getBoundingClientRect()
                        if (style.overflowX !== 'visible') {
                            box.left = Math.max(box.left, parentRect.left + parseFloat(style.borderLeftWidth))
                            box.right = Math.min(box.right, parentRect.right - parseFloat(style.borderRightWidth))
                        }
                        if (style.overflowY !== 'visible') {
                            box.top = Math.max(box.top, parentRect.top + parseFloat(style.borderTopWidth))
                            box.bottom = Math.min(box.bottom, parentRect.bottom - parseFloat(style.borderBottomWidth))
                        }
                    }
                    parent = parent.parentElement
                }
                return box
            }
            const layerOf = (element) => {
                let current = element
                while (current && current !== document.body) {
                    const position = getComputedStyle(current).position
                    if (position === 'fixed' || position === 'sticky') return current
                    current = current.parentElement
                }
                return null
            }
            const isTransparent = (color) => color === 'transparent' || /^rgba\([^,]+,[^,]+,[^,]+,\s*0\)$/.test(color) || /\/\s*0\)$/.test(color)
            const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
            const luminanceOf = (color) => {
                probe.fillStyle = '#000'
                probe.fillStyle = color
                probe.fillRect(0, 0, 1, 1)
                const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data
                return { lum: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, alpha: a / 255 }
            }

            const root = document.documentElement
            const theme = root.dataset.theme
            const result = {
                theme: { className: root.className, dataTheme: theme, palette: root.dataset.palette, radius: root.dataset.radius },
                docOverflow: root.scrollWidth - root.clientWidth,
                docScrollHeight: root.scrollHeight,
                header: null,
                panelOverflow: [],
                radius: [],
                overlayRadius: [],
                weight: [],
                shadow: [],
                doubleBorders: [],
                rowHeights: [],
                innerOverflow: [],
                brightInDark: [],
                darkInLight: [],
                textClipped: [],
            }

            const header = document.querySelector("header[data-sticky-chrome='header']")
            if (header) {
                const style = getComputedStyle(header)
                const rect = header.getBoundingClientRect()
                const inner = header.firstElementChild?.getBoundingClientRect()
                result.header = { height: rect.height, innerHeight: inner?.height ?? null, top: rect.top, position: style.position, borderBottom: style.borderBottomWidth }
            }

            const regions = [
                ['header', header],
                ['sidebar', document.querySelector('div.w-rail')],
                ['grid', document.querySelector('[role=grid]')],
                ['main', document.querySelector('main')],
                                ...[...document.querySelectorAll('aside[aria-label]')].map((element) => [`aside:${element.getAttribute('aria-label')}`, element]),
            ]
            for (const [name, element] of regions) {
                if (!element) continue
                const rect = element.getBoundingClientRect()
                if (rect.width === 0) continue
                const overflow = element.scrollWidth - element.clientWidth
                if (overflow > 1) result.panelOverflow.push(`${name} scrollW=${element.scrollWidth} clientW=${element.clientWidth} (+${overflow})`)
                if (rect.right > root.clientWidth + 0.5) result.panelOverflow.push(`${name} right=${rect.right.toFixed(1)} > viewport ${root.clientWidth}`)
            }

            const segments = []
            const elements = [...document.body.querySelectorAll('*')].filter((element) => !isDev(element) && !element.closest('script,style,noscript,template'))
            for (const element of elements) {
                const rect = element.getBoundingClientRect()
                if (rect.width === 0 || rect.height === 0) continue
                const style = getComputedStyle(element)
                if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue
                const overlay = isOverlay(element)

                const radii = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius].map(parseFloat)
                if (Math.max(...radii) > 2) (overlay ? result.overlayRadius : result.radius).push(`${describe(element)} r=${Math.max(...radii)}`)
                const weight = Number(style.fontWeight)
                if (weight >= 700 && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())) result.weight.push(`${describe(element)} w=${weight}`)
                const visibleShadow = style.boxShadow
                    .split(/,(?![^(]*\))/)
                    .map((part) => part.trim())
                    .filter((part) => part && part !== 'none' && !/^(rgba\(0, 0, 0, 0\)|oklab\([^)]*\/ 0\)|transparent) /.test(part) && !/ 0px 0px 0px 0px$/.test(part))
                if (style.boxShadow !== 'none' && visibleShadow.length > 0 && !overlay) result.shadow.push(`${describe(element)} shadow=${style.boxShadow.slice(0, 90)}`)

                if (!overlay && rect.width * rect.height > 4000 && !isTransparent(style.backgroundColor)) {
                    const { lum, alpha } = luminanceOf(style.backgroundColor)
                    if (alpha > 0.9 && theme === 'dark' && lum > 0.8) result.brightInDark.push(`${describe(element)} bg=${style.backgroundColor}`)
                    if (alpha > 0.9 && theme === 'light' && lum < 0.15) result.darkInLight.push(`${describe(element)} bg=${style.backgroundColor}`)
                }

                if (overlay) continue
                const clip = clipRect(element)
                if (clip.right - clip.left <= 0 || clip.bottom - clip.top <= 0) continue
                const sides = [
                    ['top', parseFloat(style.borderTopWidth), style.borderTopColor, style.borderTopStyle],
                    ['bottom', parseFloat(style.borderBottomWidth), style.borderBottomColor, style.borderBottomStyle],
                    ['left', parseFloat(style.borderLeftWidth), style.borderLeftColor, style.borderLeftStyle],
                    ['right', parseFloat(style.borderRightWidth), style.borderRightColor, style.borderRightStyle],
                ]
                for (const [side, width, color, lineStyle] of sides) {
                    if (!width || lineStyle === 'none' || isTransparent(color)) continue
                    let segment
                    if (side === 'top') segment = { axis: 'h', start: rect.top, end: rect.top + width, from: rect.left, to: rect.right }
                    if (side === 'bottom') segment = { axis: 'h', start: rect.bottom - width, end: rect.bottom, from: rect.left, to: rect.right }
                    if (side === 'left') segment = { axis: 'v', start: rect.left, end: rect.left + width, from: rect.top, to: rect.bottom }
                    if (side === 'right') segment = { axis: 'v', start: rect.right - width, end: rect.right, from: rect.top, to: rect.bottom }
                    if (segment.axis === 'h') {
                        if (segment.start < clip.top - 0.01 || segment.end > clip.bottom + 0.01) continue
                        segment.from = Math.max(segment.from, clip.left)
                        segment.to = Math.min(segment.to, clip.right)
                    } else {
                        if (segment.start < clip.left - 0.01 || segment.end > clip.right + 0.01) continue
                        segment.from = Math.max(segment.from, clip.top)
                        segment.to = Math.min(segment.to, clip.bottom)
                    }
                    if (segment.to - segment.from < 2) continue
                    segments.push({ ...segment, side, element, width, layer: layerOf(element) })
                }
                const background = style.backgroundColor
                if (!isTransparent(background) && element.children.length === 0 && !(element.textContent ?? '').trim()) {
                    if (rect.height <= 1.01 && rect.width > 8) segments.push({ axis: 'h', start: rect.top, end: rect.bottom, from: rect.left, to: rect.right, side: 'line', element, width: rect.height, layer: layerOf(element) })
                    if (rect.width <= 1.01 && rect.height > 8) segments.push({ axis: 'v', start: rect.left, end: rect.right, from: rect.top, to: rect.bottom, side: 'line', element, width: rect.width, layer: layerOf(element) })
                }
            }

            const seen = new Set()
            for (const axis of ['h', 'v']) {
                const list = segments.filter((segment) => segment.axis === axis).sort((a, b) => a.start - b.start)
                for (let i = 0; i < list.length; i += 1) {
                    for (let j = i + 1; j < list.length; j += 1) {
                        const a = list[i]
                        const b = list[j]
                        if (b.start - a.end > 0.6) break
                        if (a.element === b.element || a.layer !== b.layer) continue
                        const touching = Math.abs(b.start - a.end) <= 0.6 && b.start >= a.start + 0.4
                        if (!touching) continue
                        const overlap = Math.min(a.to, b.to) - Math.max(a.from, b.from)
                        if (overlap < 6) continue
                        const key = `${axis}:${Math.round(a.start)}:${describe(a.element)}|${describe(b.element)}`
                        if (seen.has(key)) continue
                        seen.add(key)
                        result.doubleBorders.push(`${axis} @${a.start.toFixed(1)}-${b.end.toFixed(1)} overlap=${overlap.toFixed(0)}px :: ${a.side} of ${describe(a.element)} || ${b.side} of ${describe(b.element)}`)
                    }
                }
            }

            const controlSelector = "button,input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]),select,a[data-slot='button'],[role=combobox]"
            const groups = new Map()
            for (const control of document.querySelectorAll(controlSelector)) {
                if (isDev(control) || control.closest('[data-slot=row-actions]')) continue
                const rect = control.getBoundingClientRect()
                if (rect.width === 0 || rect.height === 0) continue
                const style = getComputedStyle(control)
                if (style.position === 'fixed' || style.position === 'absolute' || style.visibility === 'hidden') continue
                const parent = control.parentElement
                if (!groups.has(parent)) groups.set(parent, [])
                groups.get(parent).push({ control, rect })
            }
            for (const [, group] of groups) {
                if (group.length < 2) continue
                for (let i = 0; i < group.length; i += 1) {
                    for (let j = i + 1; j < group.length; j += 1) {
                        const a = group[i]
                        const b = group[j]
                        const verticalOverlap = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top)
                        if (verticalOverlap <= 2) continue
                        if (Math.abs(a.rect.height - b.rect.height) > 0.5) result.rowHeights.push(`${describe(a.control)} h=${a.rect.height} vs ${describe(b.control)} h=${b.rect.height}`)
                    }
                }
            }

            for (const element of elements) {
                if (isOverlay(element)) continue
                const style = getComputedStyle(element)
                const rect = element.getBoundingClientRect()
                if (rect.width === 0) continue
                if (style.overflowX === 'hidden' && element.scrollWidth - element.clientWidth > 1 && !style.textOverflow.includes('ellipsis') && !element.classList.contains('sr-only'))
                    result.innerOverflow.push(`${describe(element)} scrollW=${element.scrollWidth} clientW=${element.clientWidth}`)
                if (style.textOverflow.includes('ellipsis') && element.scrollWidth - element.clientWidth > 1 && element.children.length === 0 && (element.textContent ?? '').trim().length <= 6)
                    result.textClipped.push(`${describe(element)} (very short text truncated)`)
            }

            for (const key of ['panelOverflow', 'radius', 'overlayRadius', 'weight', 'shadow', 'doubleBorders', 'rowHeights', 'innerOverflow', 'brightInDark', 'darkInLight', 'textClipped']) {
                result[key] = [...new Set(result[key])].slice(0, 30)
            }
            return result
        },
        { overlaySelector: OVERLAY_SELECTOR, devSelector: DEV_CHROME_SELECTOR },
    )

/** Collects PASS / FAIL / INFO results. record(id, check, pass, detail): pass true = PASS, false = FAIL, anything else = INFO. */
export const createRecorder = () => {
    const results = []
    const record = (id, check, pass, detail = '') => {
        const status = pass === true ? 'PASS' : pass === false ? 'FAIL' : 'INFO'
        results.push({ id, check, status, detail })
        return status
    }
    return { results, record }
}

export const formatResult = (result) => `${result.status} ${result.id} ${result.check}${result.detail ? ` :: ${result.detail}` : ''}`

/**
 * Small check runner. checks = { name: async () => void } (use record inside), only = names to run (empty = all).
 * Prints one line per result as it is recorded, a FAIL / INFO tail and a count line, and sets process.exitCode = 1 on any FAIL or thrown check.
 */
export const runChecks = async (checks, { only = [], recorder, log = console.log } = {}) => {
    const { results, record } = recorder ?? createRecorder()
    const names = Object.keys(checks).filter((name) => only.length === 0 || only.includes(name))
    const unknown = only.filter((name) => !(name in checks))
    if (unknown.length) throw new Error(`unknown check: ${unknown.join(', ')} (known: ${Object.keys(checks).join(', ')})`)
    for (const name of names) {
        const before = results.length
        try {
            await checks[name]()
        } catch (error) {
            record(name, 'check-threw', false, String(error).split('\n')[0].slice(0, 300))
        }
        for (const result of results.slice(before)) log(formatResult(result))
    }
    const count = (status) => results.filter((result) => result.status === status).length
    log(`--- ${names.length} checks: PASS ${count('PASS')} / FAIL ${count('FAIL')} / INFO ${count('INFO')}`)
    if (count('FAIL') > 0) process.exitCode = 1
    return results
}

export const mockRequests = async (query = '') => {
    const response = await fetch(`${MOCK}/__mock/requests${query ? `?${query}` : ''}`)
    return response.json()
}
