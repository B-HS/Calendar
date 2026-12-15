import { SELECTORS, isSidebarVisible, openAiPanel } from './lib.mjs'

const mobileOnly = (width) => !isSidebarVisible(width)

const EVENT_BAR = SELECTORS.eventBar

/**
 * Screen catalog. Each entry: path, optional session (default 'user'; null = logged out), cookies, storage (localStorage),
 * widths (filter), ready (selector waited after load), prepare (interaction), allowStatus (expected HTTP error statuses),
 * networkTimeout / settleMs (wait tuning), isCalendar (calendar assertions apply).
 */
export const SCREENS = [
    { name: 'login', path: '/login', session: null, ready: 'main section button', isCalendar: false },
    { name: 'home', path: '/', session: null, ready: 'main section', isCalendar: false },
    { name: 'home-logged-in', path: '/', ready: 'header nav a[href="/calendar"]', isCalendar: false },
    { name: 'about', path: '/about', session: null, ready: 'main', isCalendar: false },
    { name: 'calendar', path: '/calendar', ready: EVENT_BAR, isCalendar: true },
    { name: 'calendar-anon', path: '/calendar', session: null, ready: 'main section button', isCalendar: false },
    {
        name: 'calendar-ai',
        path: '/calendar',
        ready: EVENT_BAR,
        isCalendar: true,
        prepare: async (page) => {
            await openAiPanel(page)
        },
    },
    {
        name: 'calendar-ai-chat',
        path: '/calendar',
        ready: EVENT_BAR,
        isCalendar: true,
        prepare: async (page) => {
            await openAiPanel(page)
            await page.locator(SELECTORS.aiInput).fill('이번 달 일정을 요약해 줘')
            await page.keyboard.press('Enter')
            await page.waitForSelector('text=컨텍스트에 없는 일정은', { timeout: 20000 })
            await page.waitForTimeout(400)
        },
    },
    { name: 'calendar-no-ai', path: '/calendar', cookies: { mock_empty: 'ai-providers' }, ready: EVENT_BAR, isCalendar: true },
    { name: 'calendar-empty', path: '/calendar', cookies: { mock_empty: 'events,groups' }, ready: SELECTORS.grid, isCalendar: true },
    {
        name: 'calendar-sidebar-sheet',
        path: '/calendar',
        widths: mobileOnly,
        ready: EVENT_BAR,
        isCalendar: true,
        prepare: async (page) => {
            await page.getByRole('button', { name: '사이드바 열기' }).click()
            await page.waitForSelector('[data-slot=sheet-content]', { timeout: 10000 })
            await page.waitForTimeout(500)
        },
    },
    {
        name: 'calendar-more',
        path: '/calendar',
        ready: EVENT_BAR,
        isCalendar: true,
        prepare: async (page) => {
            await page.locator('[data-week-row] button', { hasText: '더보기' }).first().click()
            await page.waitForTimeout(600)
        },
    },
    {
        name: 'calendar-event-detail',
        path: '/calendar',
        ready: EVENT_BAR,
        isCalendar: true,
        prepare: async (page) => {
            await page.locator(EVENT_BAR).first().dblclick()
            await page.waitForTimeout(600)
        },
    },
]

export const screenByName = (name) => SCREENS.find((screen) => screen.name === name)
export const screensForWidth = (width) => SCREENS.filter((screen) => !screen.widths || screen.widths(width))

