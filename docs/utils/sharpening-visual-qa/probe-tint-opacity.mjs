import { gotoCalendar, launch, openContext } from './lib.mjs'
const browser = await launch()
for (const theme of ['light', 'dark']) {
    const context = await openContext(browser, { width: 1280, theme })
    const page = await context.newPage()
    await gotoCalendar(page)
    const rows = await page.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const toRgb = (color, base, alpha = 1) => {
            ctx.globalAlpha = 1; ctx.fillStyle = base; ctx.fillRect(0, 0, 1, 1)
            ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); ctx.globalAlpha = 1
            return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
        }
        const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
        const lab = ([r, g, b]) => { const [R, G, B] = [lin(r), lin(g), lin(b)]; const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B); const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B); const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s] }
        const dE = (a, b) => { const [p, q] = [lab(a), lab(b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }
        const probe = (cls) => { const el = document.createElement('span'); el.className = cls; document.body.appendChild(el); const v = getComputedStyle(el).backgroundColor; el.remove(); return v }
        const card = probe('bg-card'); const background = probe('bg-background')
        const cardRgb = toRgb(card, '#000'); const bgRgb = toRgb(background, '#000')
        return ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-green-500', 'bg-emerald-500', 'bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 'bg-pink-500', 'bg-slate-400'].map((cls) => {
            const color = probe(cls)
            const out = { cls }
            for (const alpha of [0.15, 0.2]) {
                const onCard = toRgb(color, card, alpha)
                out[`a${alpha}`] = `card ${dE(onCard, cardRgb).toFixed(3)} / bg ${dE(onCard, bgRgb).toFixed(3)}`
            }
            return out
        })
    })
    console.log(theme)
    console.table(rows)
    await context.close()
}
await browser.close()
