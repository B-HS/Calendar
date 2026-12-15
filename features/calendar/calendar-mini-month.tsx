'use client'

import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@sharpening/shadcn/components/button'
import dayjs from 'dayjs'
import type { FC } from 'react'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { getMonthDays, isSameMonth, isToday } from '@/shared/lib/calendar-utils'
import { cn } from '@/shared/lib/utils'

export const CalendarMiniMonth: FC = () => {
    const { currentDate, goToPrevMonth, goToNextMonth, locale } = useCalendar()
    const d = dayjs(currentDate)
    const weeks = getMonthDays(d.year(), d.month())
    const title = `${locale.monthNames[d.month()]} ${d.year()}`

    return (
        <div className='shrink-0 border-b border-sidebar-border'>
            <div className='flex h-sub-bar items-stretch border-b border-sidebar-border'>
                <span className='flex min-w-0 flex-1 items-center ps-3 text-xs font-semibold'>
                    <span className='truncate leading-normal'>{title}</span>
                </span>
                <Button
                    variant='ghost'
                    size='bar-icon'
                    aria-label={locale.prevMonth}
                    className='border-s border-sidebar-border'
                    onClick={goToPrevMonth}>
                    <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden='true' />
                </Button>
                <Button
                    variant='ghost'
                    size='bar-icon'
                    aria-label={locale.nextMonth}
                    className='border-s border-sidebar-border'
                    onClick={goToNextMonth}>
                    <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden='true' />
                </Button>
            </div>
            <div className='px-3 py-2'>
                <div className='grid grid-cols-7'>
                    {locale.weekdays.map((day) => (
                        <div key={day} className='flex h-6 items-center justify-center text-3xs font-medium text-muted-foreground'>
                            {day}
                        </div>
                    ))}
                </div>
                {weeks.map((week, weekIndex) => (
                    <div key={weekIndex} className='grid grid-cols-7'>
                        {week.map((date, dayIndex) => {
                            const isCurrentMonth = isSameMonth(date, currentDate)
                            const isTodayDate = isToday(date)
                            return (
                                <div key={dayIndex} className='flex h-7 items-center justify-center text-2xs'>
                                    <span
                                        className={cn(
                                            'flex size-5 items-center justify-center',
                                            !isCurrentMonth && 'text-muted-foreground',
                                            isTodayDate && 'rounded-[var(--sp-radius-control)] bg-primary font-semibold text-primary-foreground',
                                        )}>
                                        {date.getDate()}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                ))}
            </div>
        </div>
    )
}
