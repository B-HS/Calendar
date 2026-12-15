// Usage: node smoke.mjs [--widths 380,1280] [--themes dark,light] [--screens login,home,about,calendar,calendar-ai] [--out smoke]
// Opens each screen and records HTTP status, console / page errors, hydration warnings, failed or >= 400 localhost requests,
// calendar DOM facts, and a screenshot (shots/<screen>-<width>-<theme>.png). Writes <out>.json and prints one line per scene.
import { writeFileSync } from 'node:fs'
import { attachConsole, calendarFacts, consoleErrors, contextOptionsFor, hydrationWarnings, launch, openContext, openScreen, SHOTS } from './lib.mjs'
import { screenByName } from './screens.mjs'

const argv = process.argv.slice(2)
const flag = (name, fallback) => {
    const index = argv.indexOf(`--${name}`)
    return index === -1 ? fallback : argv[index + 1]
}
const widths = flag('widths', '380,1280').split(',').map(Number)
const themes = flag('themes', 'dark,light').split(',')
const names = flag('screens', 'login,home,about,calendar,calendar-ai').split(',')
const out = flag('out', 'smoke')

const browser = await launch()
const results = []
for (const name of names) {
    const screen = screenByName(name)
    if (!screen) throw new Error(`unknown screen ${name}`)
    for (const width of widths) {
        if (screen.widths && !screen.widths(width)) continue
        for (const theme of themes) {
            const context = await openContext(browser, contextOptionsFor(screen, { width, theme }))
            const page = await context.newPage()
            const messages = attachConsole(page, { allowStatus: screen.allowStatus ?? [] })
            const { response, isReady, prepareError } = await openScreen(page, screen)
            const file = `${SHOTS}${name}-${width}-${theme}.png`
            await page.screenshot({ path: file })
            const facts = screen.isCalendar ? await calendarFacts(page) : null
            const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
            const result = {
                screen: name,
                width,
                theme,
                file,
                url: new URL(page.url()).pathname,
                status: response?.status() ?? null,
                isReady,
                prepareError,
                themeApplied: await page.evaluate(() => document.documentElement.dataset.theme),
                docOverflow,
                consoleErrors: consoleErrors(messages).map((item) => item.text),
                warnings: messages.filter((item) => item.type === 'warning').map((item) => item.text),
                hydration: hydrationWarnings(messages).map((item) => item.text),
                failedRequests: context.qa.failedRequests,
                badResponses: context.qa.badResponses,
                blockedExternal: [...new Set(context.qa.blocked.map((item) => item.host))],
                facts,
            }
            results.push(result)
            const problems = result.consoleErrors.length + result.hydration.length + result.failedRequests.length + result.badResponses.length
            console.log(
                `${isReady && !prepareError && problems === 0 ? 'OK  ' : 'CHECK'} ${name} ${width} ${theme} status=${result.status} url=${result.url} errors=${result.consoleErrors.length} hydration=${result.hydration.length} failed=${result.failedRequests.length} bad=${result.badResponses.length} overflow=${docOverflow}${facts ? ` bars=${facts.eventBars} groups=${facts.groupRows} more=${facts.moreButtons} aiToggle=${facts.hasAiToggle} aiPanel=${facts.hasAiPanel}` : ''}${prepareError ? ` prepareError=${prepareError}` : ''}`,
            )
            await context.close()
        }
    }
}
await browser.close()
writeFileSync(new URL(`./${out}.json`, import.meta.url), JSON.stringify(results, null, 2))
