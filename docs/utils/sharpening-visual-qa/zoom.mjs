// Usage: node zoom.mjs <screen-name | /path> <width> <dark|light> <x> <y> <w> <h> [out-name] [--cookie k=v]... [--storage k=v]... [--selector <css>] [--scale 2]
// Renders the screen at deviceScaleFactor 2 (default) and saves the clip rectangle (CSS px) as shots/<out-name>.png.
// With --selector, the clip is relative to that element's box (x/y offsets added to its top-left; w/h 0 = element size).
import { attachConsole, contextOptionsFor, launch, openContext, openScreen, SHOTS } from './lib.mjs'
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
    if (key === 'cookie' || key === 'storage') flags[key].push(argv[++index])
    else flags[key] = argv[++index]
}
const [target, widthArg, theme = 'dark', x = '0', y = '0', w = '400', h = '200', outName] = positional
if (!target || !widthArg) {
    console.error('usage: node zoom.mjs <screen|/path> <width> <theme> <x> <y> <w> <h> [out-name] [flags]')
    process.exit(1)
}
const toPairs = (list) => Object.fromEntries(list.map((pair) => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)]))
const screen = target.startsWith('/') ? { name: 'path', path: target, isCalendar: true } : screenByName(target)
if (!screen) {
    console.error(`unknown screen: ${target}`)
    process.exit(1)
}
const width = Number(widthArg)
const browser = await launch()
const options = contextOptionsFor(screen, { width, theme, extraCookies: toPairs(flags.cookie) })
options.storage = { ...options.storage, ...toPairs(flags.storage) }
options.deviceScaleFactor = Number(flags.scale ?? 2)
const context = await openContext(browser, options)
const page = await context.newPage()
attachConsole(page)
await openScreen(page, screen)
let clip = { x: Number(x), y: Number(y), width: Number(w), height: Number(h) }
if (flags.selector) {
    const box = await page.locator(flags.selector).first().boundingBox()
    if (!box) {
        console.error(`selector not found: ${flags.selector}`)
        process.exit(1)
    }
    clip = { x: box.x + clip.x, y: box.y + clip.y, width: clip.width || box.width, height: clip.height || box.height }
}
const name = outName ?? `zoom-${target.startsWith('/') ? 'path' : target}-${width}-${theme}-${Math.round(clip.x)}-${Math.round(clip.y)}`
await page.screenshot({ path: `${SHOTS}${name}.png`, clip })
console.log(JSON.stringify({ file: `${SHOTS}${name}.png`, clip }))
await browser.close()
