'use client'

import { DAYS_IN_WEEK, WEEKS_IN_GRID } from '@/shared/constant/calendar'
import { cn } from '@/shared/lib/utils'
import { useDroppable } from '@dnd-kit/core'
import type { FC, MouseEvent } from 'react'
import { formatDate, isSameMonth, isToday } from '@/shared/lib/calendar-utils'
import type { CalendarDropData, CalendarEvent } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'

type CalendarCellProps = {
    date: Date
    dayIndex: number
    weekIndex: number
    onDoubleClick: (date: string) => void
    onShowMore: (date: string, events: CalendarEvent[]) => void
    overflowEvents: CalendarEvent[]
}

export const CalendarCell: FC<CalendarCellProps> = ({ date, dayIndex, weekIndex, onDoubleClick }) => {
    const { currentDate, selectedDate, selectDate } = useCalendar()
    const dateStr = formatDate(date)
    const isCurrentMonth = isSameMonth(date, currentDate)
    const isTodayDate = isToday(date)
    const isSelected = selectedDate === dateStr

    const { setNodeRef, isOver } = useDroppable({
        id: `cell-${dateStr}`,
        data: { date: dateStr, dayIndex, weekIndex } satisfies CalendarDropData,
    })

    const handleDoubleClick = (e: MouseEvent) => {
        if ((e.target as HTMLElement).closest('[role="button"]')) return
        onDoubleClick(dateStr)
    }

    return (
        <div
            ref={setNodeRef}
            role='gridcell'
            aria-label={dateStr}
            aria-selected={isSelected}
            className={cn(
                'relative min-h-[120px] border-e border-b border-border bg-card p-0.5',
                dayIndex === 0 && 'text-destructive',
                dayIndex === DAYS_IN_WEEK - 1 && 'border-e-0 text-info',
                weekIndex === WEEKS_IN_GRID - 1 && 'border-b-0',
                !isCurrentMonth && 'bg-background',
                isSelected && 'bg-selection',
                isOver && 'bg-muted outline-1 -outline-offset-1 outline-signal',
            )}
            onClick={() => selectDate(dateStr)}
            onDoubleClick={handleDoubleClick}>
            <div className={cn('flex h-6 items-center justify-end px-1 text-xs', !isCurrentMonth && 'text-muted-foreground')}>
                <span
                    className={cn(
                        'flex size-5 items-center justify-center',
                        isTodayDate && 'rounded-[var(--sp-radius-control)] bg-primary font-semibold text-primary-foreground',
                    )}>
                    {date.getDate()}
                </span>
            </div>
        </div>
    )
}
