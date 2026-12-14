export const EVENT_COLORS = [
    'bg-red-500',
    'bg-orange-500',
    'bg-amber-500',
    'bg-green-500',
    'bg-emerald-500',
    'bg-blue-500',
    'bg-indigo-500',
    'bg-purple-500',
    'bg-pink-500',
] as const

export type EventColor = (typeof EVENT_COLORS)[number]

export const GROUP_COLOR_FALLBACK = 'bg-slate-400'

export const EVENT_COLOR_LABEL = {
    'bg-red-500': '빨강',
    'bg-orange-500': '주황',
    'bg-amber-500': '호박',
    'bg-green-500': '초록',
    'bg-emerald-500': '에메랄드',
    'bg-blue-500': '파랑',
    'bg-indigo-500': '남색',
    'bg-purple-500': '보라',
    'bg-pink-500': '분홍',
} satisfies Record<EventColor, string>

export const isEventColor = (value: string): value is EventColor => EVENT_COLORS.some((color) => color === value)
