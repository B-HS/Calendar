// Usage: node shot.mjs <screen-name | /path> <width> <dark|light> [out-name] [--full] [--coarse] [--no-prepare]
//        [--session user|expired|-] [--cookie k=v]... [--storage k=v]... [--wait <selector>] [--click <selector>] [--scale 2]
// Screen names come from screens.mjs. A /path opens that URL as-is (logged in unless --session -).
import { attachConsole, calendarFacts, consoleErrors, contextOptionsFor, hydrationWarnings, launch, openContext, openScreen, settle, SHOTS } from './lib.mjs'
import { screenByName } from './screens.mjs'

const argv = process.argv.slice(2)
const positional = []
const flags = { cookie: [], storage: [] }
for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (!arg.startsWith('--')) {
        positional.push(arg)
        continue
    }
    const key = arg.slice(2)
    if (['full', 'coarse', 'no-prepare'].includes(key)) flags[key] = true
    else if (key === 'cookie' || key === 'storage') flags[key].push(argv[++index])
    else flags[key] = argv[++index]
}
const [target, widthArg = '1280', theme = 'dark', outName] = positional
if (!target) {
    console.error('usage: node shot.mjs <screen|/path> <width> <dark|light> [out-name] [flags]')
    process.exit(1)
}
const width = Number(widthArg)
const toPairs = (list) => Object.fromEntries(list.map((pair) => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)]))
const base = target.startsWith('/') ? { name: 'path', path: target, isCalendar: true } : screenByName(target)
if (!base) {
    console.error(`unknown screen: ${target}`)
    process.exit(1)
}
const screen = { ...base, ...(flags['no-prepare'] ? { prepare: undefined } : {}), ...(flags.wait ? { ready: flags.wait } : {}) }
if (flags.session) screen.session = flags.session === '-' ? null : flags.session

const browser = await launch()
const options = contextOptionsFor(screen, { width, theme, coarse: !!flags.coarse, extraCookies: toPairs(flags.cookie) })
options.storage = { ...options.storage, ...toPairs(flags.storage) }
if (flags.scale) options.deviceScaleFactor = Number(flags.scale)
const context = await openContext(browser, options)
const page = await context.newPage()
const messages = attachConsole(page, { allowStatus: screen.allowStatus ?? [] })
const { response, isReady, prepareError } = await openScreen(page, screen)
if (flags.click) {
    await page.locator(flags.click).first().click()
    await settle(page, 500)
}
const name = outName ?? `${target.startsWith('/') ? 'path' : target}-${width}-${theme}`
const file = `${SHOTS}${name}.png`
await page.screenshot({ path: file, fullPage: !!flags.full })
const facts = page.url().includes('/calendar') ? await calendarFacts(page) : null
console.log(
    JSON.stringify(
        {
            file,
            url: page.url(),
            status: response?.status(),
            isReady,
            prepareError,
            consoleErrors: consoleErrors(messages),
            hydrationWarnings: hydrationWarnings(messages),
            failedRequests: context.qa.failedRequests,
            badResponses: context.qa.badResponses,
            blocked: [...new Set(context.qa.blocked.map((item) => item.host))],
            facts,
        },
        null,
        1,
    ),
)
await browser.close()
