import { randomUUID } from 'node:crypto'
import { MOCK, SHOTS, gotoCalendar, launch, openContext } from './lib.mjs'
const scope = randomUUID()
const headers = { 'Content-Type': 'application/json', Cookie: `mock_session=user; mock_scope=${scope}` }
const create = async (body) => (await fetch(`${MOCK}/api/calendar/events/create`, { method: 'POST', headers, body: JSON.stringify(body) })).status
console.log(await create({ title: '그룹 없는 연말 연휴', startDate: '2026-12-31', endDate: '2027-01-04', isAllDay: true }))
console.log(await create({ title: '그룹 없는 전월 일정', startDate: '2026-11-29', endDate: '2026-11-30', isAllDay: false, startTime: '09:00', endTime: '10:00' }))
const browser = await launch()
for (const theme of ['light', 'dark']) {
    const context = await openContext(browser, { width: 1280, theme, scope, deviceScaleFactor: 2 })
    const page = await context.newPage()
    await gotoCalendar(page)
    const grid = await page.locator('[role="grid"]').boundingBox()
    await page.screenshot({ path: `${SHOTS}grid-probe-fallback-out-of-month-${theme}.png`, clip: { x: grid.x, y: grid.y + 520, width: grid.width, height: grid.height - 520 } })
    await page.screenshot({ path: `${SHOTS}grid-probe-fallback-top-${theme}.png`, clip: { x: grid.x, y: grid.y, width: grid.width / 2, height: 160 } })
    await context.close()
}
await browser.close()
