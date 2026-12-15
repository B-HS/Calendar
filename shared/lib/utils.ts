import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { GROUP_COLOR_FALLBACK, isEventColor } from '@/shared/constant/color'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export const createPointerVirtualRef = ({ x, y }: { x: number; y: number }) => ({
    current: { getBoundingClientRect: () => DOMRect.fromRect({ x, y, width: 0, height: 0 }) },
})

export const resolveGroupColor = (color?: string | null) => (color && isEventColor(color) ? color : GROUP_COLOR_FALLBACK)
