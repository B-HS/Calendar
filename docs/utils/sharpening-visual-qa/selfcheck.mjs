// Helper self-check against the live app: node selfcheck.mjs [check ...]. Verifies the selectors and helpers in lib.mjs on the real DOM.
import { SELECTORS, attachConsole, calendarFacts, collectQa, createRecorder, dateCell, docOverflow, eventBarByTitle, gotoCalendar, launch, measure, openAiPanel, openContext, openSidebar, readTheme, rectOf, rectsOf, runChecks, setTheme, surfacesInViewport } from './lib.mjs'

const only = process.argv.slice(2)
const browser = await launch()
const recorder = createRecorder()
const { record } = recorder

const withCalendar = async (options, run) => {
    const context = await openContext(browser, options)
    const page = await context.newPage()
    const messages = attachConsole(page)
    await gotoCalendar(page)
    try {
        await run({ page, context, messages, id: `${options.width}-${options.theme ?? 'dark'}` })
    } finally {
        await context.close()
    }
}

const COUNT_SELECTORS = ['header', 'headerTitle', 'weekdayRow', 'weekdayCell', 'weekRow', 'cell', 'eventBar', 'resizeHandle', 'moreButton', 'groupRow', 'miniCalendar', 'groupList', 'exportArea', 'main', 'grid']
const EXPECTED = { weekdayCell: 7, weekRow: 6, cell: 42, groupRow: 12, miniCalendar: 1, groupList: 1, exportArea: 1, weekdayRow: 1, grid: 1, header: 1, headerTitle: 1 }

const CHECKS = {
    selectorsDesktop: async () =>
        withCalendar({ width: 1280 }, async ({ page, id }) => {
            for (const name of COUNT_SELECTORS) {
                const count = await page.locator(SELECTORS[name]).count()
                const expected = EXPECTED[name]
                record(id, `selector ${name}`, expected === undefined ? count > 0 : count === expected, `count=${count}${expected === undefined ? '' : ` expected=${expected}`}`)
            }
            const facts = await calendarFacts(page)
            record(id, 'facts bars > 0', facts.eventBars > 0, JSON.stringify({ bars: facts.eventBars, groups: facts.groupRows, more: facts.moreButtons }))
            record(id, 'sidebar visible', await page.locator(SELECTORS.sidebar).isVisible())
            record(id, 'header height 44', (await rectOf(page, SELECTORS.header))?.height === 44)
        }),
    selectorsMobile: async () =>
        withCalendar({ width: 380 }, async ({ page, id }) => {
            record(id, 'sidebar inline hidden', !(await page.locator(SELECTORS.sidebar).isVisible()))
            record(id, 'sidebarOpen button visible', await page.locator(SELECTORS.sidebarOpen).isVisible())
            const container = await openSidebar(page)
            record(id, 'sidebar sheet groups', (await page.locator(`${container} ${SELECTORS.groupRow}`).count()) === 12, container)
            record(id, 'header height 40', (await rectOf(page, SELECTORS.header))?.height === 40)
        }),
    aiPanel: async () => {
        for (const width of [1280, 380]) {
            await withCalendar({ width }, async ({ page, id }) => {
                await openAiPanel(page)
                const facts = await calendarFacts(page)
                record(id, 'ai panel present', facts.hasAiPanel)
                const panel = await rectOf(page, SELECTORS.aiPanel)
                record(id, 'ai panel rect', !!panel && panel.width > 0, JSON.stringify(panel && { x: panel.x, w: panel.width, h: panel.height }))
                const surfaces = await surfacesInViewport(page)
                record(id, 'floating surfaces inside viewport', surfaces.every((surface) => surface.isInside), JSON.stringify(surfaces.map((surface) => `${surface.name}:${surface.isInside}`)))
            })
        }
    },
    theme: async () =>
        withCalendar({ width: 1280, theme: 'dark' }, async ({ page, id }) => {
            const light = await setTheme(page, 'light')
            record(id, 'setTheme light', light.dataTheme === 'light' && light.className.includes('light'), JSON.stringify(light))
            const dark = await setTheme(page, 'dark')
            record(id, 'setTheme dark', dark.dataTheme === 'dark' && dark.className.includes('dark'), JSON.stringify(dark))
            record(id, 'readTheme', (await readTheme(page)).dataTheme === 'dark')
        }),
    measures: async () => {
        for (const [width, theme] of [[1280, 'dark'], [380, 'light']]) {
            await withCalendar({ width, theme }, async ({ page, id }) => {
                record(id, 'docOverflow 0', (await docOverflow(page)) === 0)
                const result = await measure(page)
                record(id, 'measure ran', !!result.header, JSON.stringify(result.header))
                const bars = await rectsOf(page, SELECTORS.eventBar)
                record(id, 'rectsOf bars', bars.length > 0 && bars.every((bar) => bar.height === 24), `n=${bars.length} heights=${[...new Set(bars.map((bar) => bar.height))]}`)
                record(id, 'eventBarByTitle', (await eventBarByTitle(page, '치과').count()) === 1)
                record(id, 'dateCell today', (await dateCell(page, new Date().toISOString().slice(0, 10)).count()) === 1)
            })
        }
    },
    consoleClean: async () =>
        withCalendar({ width: 1280 }, async ({ page, context, messages, id }) => {
            await openAiPanel(page)
            const qa = collectQa(context, messages)
            record(id, 'console errors 0', qa.consoleErrors.length === 0, qa.consoleErrors.join(' || ').slice(0, 300))
            record(id, 'hydration 0', qa.hydration.length === 0)
            record(id, 'radix 0', qa.radix.length === 0, qa.radix.join(' || ').slice(0, 300))
            record(id, 'requests ok', qa.failedRequests.length + qa.badResponses.length === 0, JSON.stringify([...qa.failedRequests, ...qa.badResponses]).slice(0, 300))
        }),
}

await runChecks(CHECKS, { only, recorder })
await browser.close()
