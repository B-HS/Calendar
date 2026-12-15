// Representative final screenshots (shots/final-*.png, follow-up scenes shots/followup-*.png) with per-scene console / request checks.
// Usage: node final-shots.mjs [scene-name ...]   (scene options: prefix, cookies, allow = expected console/request problems)
import { attachConsole, collectQa, docOverflow, gotoApp, gotoCalendar, launch, openAiPanel, openContext, SELECTORS, SHOTS } from './lib.mjs'

const only = process.argv.slice(2)
const browser = await launch()
const results = []

const findEmptyDate = (page) =>
    page.evaluate(() => {
        const rows = [...document.querySelectorAll('[data-week-row]')]
        const bars = [...document.querySelectorAll('[data-week-row] .pointer-events-auto > [role="button"], [data-week-row] button')].map((element) => element.getBoundingClientRect())
        const month = rows[1].querySelector('[role="gridcell"]').getAttribute('aria-label').slice(0, 7)
        for (const row of rows.slice(1, 4)) {
            for (const cell of [...row.querySelectorAll(':scope > [role="gridcell"]')].slice(1, 6)) {
                const date = cell.getAttribute('aria-label')
                if (date.slice(0, 7) !== month) continue
                const rect = cell.getBoundingClientRect()
                const hit = bars.some((bar) => bar.right > rect.left + 1 && bar.left < rect.right - 1 && bar.bottom > rect.top && bar.top < rect.bottom)
                if (!hit) return date
            }
        }
        return null
    })

const sendAiQuestion = async (page) => {
    await openAiPanel(page)
    await page.locator(SELECTORS.aiInput).fill('이번 달 일정을 표로 요약해 줘')
    await page.keyboard.press('Enter')
    await page.waitForSelector('text=컨텍스트에 없는 일정은', { timeout: 20000 })
    await page.waitForTimeout(500)
    return {
        inSheet: await page.locator(`${SELECTORS.sheetContent} ${SELECTORS.aiPanel}`).count(),
        markdown: await page.locator(`${SELECTORS.aiPanel} [data-slot=markdown] table`).count(),
    }
}

const openEventForm = async (page) => {
    const date = await findEmptyDate(page)
    const cell = await page.locator(`[role="gridcell"][aria-label="${date}"]`).boundingBox()
    await page.mouse.dblclick(cell.x + cell.width / 2, cell.y + cell.height - 8)
    await page.waitForSelector('[data-slot=dialog-content]', { state: 'visible' })
    await page.waitForTimeout(400)
    return date
}

const openEditPopover = async (page) => {
    const bar = page.locator(SELECTORS.eventBar, { hasText: '치과 예약' }).first()
    const box = await bar.boundingBox()
    await page.mouse.click(box.x + Math.min(26, box.width / 2), box.y + 12, { button: 'right' })
    await page.waitForSelector('[data-slot=context-menu-content]', { state: 'visible' })
    await page.waitForTimeout(200)
    await page.locator('[data-slot=context-menu-content]').getByRole('menuitem', { name: '일정 수정' }).click()
    await page.waitForSelector('[data-slot=popover-content][aria-label="일정 수정"]', { state: 'visible' })
    await page.waitForTimeout(600)
}

const previousDay = (ymd) => new Date(Date.parse(`${ymd}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)

const fieldErrorTexts = (page) => page.locator('[data-slot=field-error]').allTextContents()

const LOAD_FAILURE = /mock failure|status of 500/

const SCENES = [
    { name: 'calendar-1280-dark', width: 1280, theme: 'dark' },
    { name: 'calendar-1280-light', width: 1280, theme: 'light' },
    { name: 'calendar-380-dark', width: 380, theme: 'dark' },
    { name: 'calendar-380-light', width: 380, theme: 'light' },
    { name: 'calendar-1920-dark', width: 1920, theme: 'dark' },
    {
        name: 'ai-inline-1280-dark',
        width: 1280,
        theme: 'dark',
        run: async (page) => {
            await openAiPanel(page)
            await page.locator(SELECTORS.aiInput).fill('이번 달 일정을 요약해 줘')
            await page.keyboard.press('Enter')
            await page.waitForSelector('text=컨텍스트에 없는 일정은', { timeout: 20000 })
            await page.waitForTimeout(500)
            return { visible: await page.locator(SELECTORS.aiPanel).isVisible() }
        },
    },
    {
        name: 'event-form-1280-light',
        width: 1280,
        theme: 'light',
        run: async (page) => {
            const date = await findEmptyDate(page)
            const cell = await page.locator(`[role="gridcell"][aria-label="${date}"]`).boundingBox()
            await page.mouse.dblclick(cell.x + cell.width / 2, cell.y + cell.height - 8)
            await page.waitForSelector('[data-slot=dialog-content]', { state: 'visible' })
            await page.waitForTimeout(400)
            await page.locator('#event-title').fill('팀 회고')
            await page.locator('[data-slot=dialog-content]').getByRole('checkbox').click()
            await page.locator('[data-slot=dialog-content]').getByRole('radio', { name: '초록' }).click()
            await page.waitForTimeout(250)
            return { date, visible: await page.locator('[data-slot=dialog-content]').isVisible() }
        },
    },
    {
        name: 'edit-popover-1280-dark',
        width: 1280,
        theme: 'dark',
        run: async (page) => {
            const bar = page.locator(SELECTORS.eventBar, { hasText: '치과 예약' }).first()
            const box = await bar.boundingBox()
            await page.mouse.click(box.x + Math.min(26, box.width / 2), box.y + 12, { button: 'right' })
            await page.waitForSelector('[data-slot=context-menu-content]', { state: 'visible' })
            await page.waitForTimeout(200)
            await page.locator('[data-slot=context-menu-content]').getByRole('menuitem', { name: '일정 수정' }).click()
            await page.waitForSelector('[data-slot=popover-content][aria-label="일정 수정"]', { state: 'visible' })
            await page.waitForTimeout(600)
            return { visible: await page.locator('[data-slot=popover-content][aria-label="일정 수정"]').isVisible() }
        },
    },
    {
        name: 'day-drawer-380-light',
        width: 380,
        theme: 'light',
        run: async (page) => {
            await page.locator('[data-week-row] button', { hasText: '더보기' }).first().click()
            await page.waitForSelector('[data-slot=drawer-content]', { state: 'visible' })
            await page.waitForTimeout(700)
            return { visible: await page.locator('[data-slot=drawer-content]').isVisible() }
        },
    },
    {
        name: 'group-menu-1280-dark',
        width: 1280,
        theme: 'dark',
        run: async (page) => {
            await page.locator(SELECTORS.groupRow).nth(1).click({ button: 'right' })
            await page.waitForSelector('[data-slot=context-menu-content]', { state: 'visible' })
            await page.waitForTimeout(350)
            return { items: await page.locator('[data-slot=context-menu-content] [role=menuitem]').allTextContents() }
        },
    },
    {
        name: 'event-menu-1280-dark',
        width: 1280,
        theme: 'dark',
        run: async (page) => {
            const bar = page.locator(SELECTORS.eventBar, { hasText: '치과 예약' }).first()
            const box = await bar.boundingBox()
            await page.mouse.click(box.x + Math.min(26, box.width / 2), box.y + 12, { button: 'right' })
            await page.waitForSelector('[data-slot=context-menu-content]', { state: 'visible' })
            await page.waitForTimeout(350)
            return { items: (await page.locator('[data-slot=context-menu-content] [role=menuitem]').count()) }
        },
    },
    { name: 'calendar-1280-dark', prefix: 'followup', width: 1280, theme: 'dark' },
    { name: 'calendar-1280-light', prefix: 'followup', width: 1280, theme: 'light' },
    { name: 'calendar-380-dark', prefix: 'followup', width: 380, theme: 'dark' },
    { name: 'ai-sheet-1024-dark', prefix: 'followup', width: 1024, theme: 'dark', run: sendAiQuestion },
    { name: 'ai-inline-md-1280-dark', prefix: 'followup', width: 1280, theme: 'dark', run: sendAiQuestion },
    { name: 'ai-inline-md-1280-light', prefix: 'followup', width: 1280, theme: 'light', run: sendAiQuestion },
    { name: 'load-error-1280-dark', prefix: 'followup', width: 1280, theme: 'dark', path: '/calendar', ready: '[role=alert] h1', cookies: { mock_fail: 'events' }, allow: LOAD_FAILURE, run: async (page) => ({ alert: await page.locator('[role=alert]:has(h1)').innerText() }) },
    { name: 'load-error-380-light', prefix: 'followup', width: 380, theme: 'light', path: '/calendar', ready: '[role=alert] h1', cookies: { mock_fail: 'events' }, allow: LOAD_FAILURE, run: async (page) => ({ alert: await page.locator('[role=alert]:has(h1)').innerText() }) },
    {
        name: 'form-errors-1280-light',
        prefix: 'followup',
        width: 1280,
        theme: 'light',
        run: async (page) => {
            const date = await openEventForm(page)
            await page.locator('#event-end').fill(previousDay(date))
            await page.locator('[data-slot=dialog-content]').getByRole('button', { name: '저장' }).click()
            await page.waitForTimeout(300)
            return { date, errors: await fieldErrorTexts(page) }
        },
    },
    {
        name: 'edit-errors-1280-dark',
        prefix: 'followup',
        width: 1280,
        theme: 'dark',
        run: async (page) => {
            await openEditPopover(page)
            const end = await page.locator('#edit-end').inputValue()
            await page.locator('#edit-title').fill('')
            await page.locator('#edit-end').fill(previousDay(end))
            await page.locator('[data-slot=popover-content]').getByRole('button', { name: '저장' }).click()
            await page.waitForTimeout(300)
            return { errors: await fieldErrorTexts(page) }
        },
    },
    {
        name: 'sheet-export-380-dark',
        prefix: 'followup',
        width: 380,
        theme: 'dark',
        run: async (page) => {
            await page.getByRole('button', { name: '사이드바 열기' }).click()
            await page.waitForSelector(`${SELECTORS.sheetContent} ${SELECTORS.groupRow}`, { state: 'visible' })
            await page.waitForTimeout(500)
            return {
                caldavButtons: await page.locator(SELECTORS.sheetContent).getByRole('button', { name: 'CalDAV 프로필 저장' }).count(),
                icsLinks: await page.locator(`${SELECTORS.sheetContent} a[download="calendar.ics"]`).count(),
            }
        },
    },
    { name: 'home-1280-dark', width: 1280, theme: 'dark', path: '/', session: null, ready: 'main section' },
    { name: 'home-380-light', width: 380, theme: 'light', path: '/', session: null, ready: 'main section' },
    { name: 'login-380-dark', width: 380, theme: 'dark', path: '/login', session: null, ready: 'main section button' },
]

for (const scene of SCENES.filter((item) => only.length === 0 || only.includes(item.name))) {
    const context = await openContext(browser, { width: scene.width, theme: scene.theme, session: scene.session === undefined ? 'user' : scene.session, cookies: scene.cookies ?? {} })
    const page = await context.newPage()
    const messages = attachConsole(page)
    const file = `${SHOTS}${scene.prefix ?? 'final'}-${scene.name}.png`
    let detail = null
    let error = null
    try {
        if (scene.path) await gotoApp(page, scene.path, { ready: scene.ready })
        else await gotoCalendar(page)
        await page.evaluate(() => document.fonts.ready)
        if (scene.run) detail = await scene.run(page)
        await page.mouse.move(0, page.viewportSize().height - 1)
        await page.waitForTimeout(150)
        await page.screenshot({ path: file })
    } catch (caught) {
        error = String(caught).split('\n')[0].slice(0, 300)
    }
    const qa = collectQa(context, messages)
    const problems = [...qa.consoleErrors, ...qa.hydration, ...qa.radix, ...qa.failedRequests.map((item) => `failed ${item.url}`), ...qa.badResponses.map((item) => `${item.status} ${item.url}`)].filter((item) => !(scene.allow && scene.allow.test(item)))
    const overflow = await docOverflow(page).catch(() => null)
    const status = !error && problems.length === 0 && overflow === 0 ? 'PASS' : 'FAIL'
    results.push(status)
    console.log(`${status} ${scene.prefix ?? 'final'}-${scene.name} :: file=${file} overflow=${overflow} problems=${JSON.stringify(problems).slice(0, 300)} error=${error} detail=${JSON.stringify(detail)}`)
    await context.close()
}
console.log(`--- ${results.length} scenes: PASS ${results.filter((item) => item === 'PASS').length} / FAIL ${results.filter((item) => item === 'FAIL').length}`)
await browser.close()
