// Template for a focused check script. Copy it, change CHECKS, run: node example-check.mjs [check-name ...]
// Each check opens catalog screens (screens.mjs) or raw paths, interacts, measures, and records PASS / FAIL / INFO lines.
import { SELECTORS, attachConsole, consoleErrors, contextOptionsFor, createRecorder, launch, openContext, openScreen, rectOf, runChecks, SHOTS } from './lib.mjs'
import { screenByName } from './screens.mjs'

const only = process.argv.slice(2)
const browser = await launch()
const { results, record } = createRecorder()

const withScreen = async (name, { width, theme = 'dark', coarse = false, cookies = {} }, run) => {
    const screen = screenByName(name)
    const context = await openContext(browser, contextOptionsFor(screen, { width, theme, coarse, extraCookies: cookies }))
    const page = await context.newPage()
    const messages = attachConsole(page, { allowStatus: screen.allowStatus ?? [] })
    const opened = await openScreen(page, screen)
    try {
        await run({ page, context, opened, id: `${name}-${width}-${theme}` })
    } finally {
        const errors = consoleErrors(messages)
        if (errors.length) record(`${name}-${width}-${theme}`, 'console-errors', false, errors.map((item) => item.text).join(' || ').slice(0, 300))
        await context.close()
    }
}

const CHECKS = {
    aiPanelWidth: async () => {
        for (const width of [1024, 1280, 1920]) {
            await withScreen('calendar-ai', { width }, async ({ page, id }) => {
                const aside = await rectOf(page, SELECTORS.aiPanel)
                const main = await rectOf(page, 'main')
                record(id, 'ai-panel inline >= 320px', (aside?.width ?? 0) >= 320, `aside=${aside?.width} main=${main?.width}`)
            })
        }
    },
    gridFillsMain: async () => {
        for (const width of [380, 768, 1280]) {
            await withScreen('calendar', { width }, async ({ page, id }) => {
                const grid = await rectOf(page, SELECTORS.grid)
                const main = await rectOf(page, 'main')
                record(id, 'grid width equals main width', Math.abs((grid?.width ?? 0) - (main?.width ?? -1)) <= 1, `grid=${grid?.width} main=${main?.width}`)
                await page.screenshot({ path: `${SHOTS}example-grid-${width}.png` })
            })
        }
    },
    coarseTouchExample: async () => {
        await withScreen('calendar', { width: 380, theme: 'light', coarse: true }, async ({ page, id }) => {
            const isCoarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
            record(id, 'pointer: coarse emulated', isCoarse)
        })
    },
}

await runChecks(CHECKS, { only, recorder: { results, record } })
await browser.close()
