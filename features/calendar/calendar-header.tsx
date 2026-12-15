'use client'

import { ArrowLeft01Icon, ArrowRight01Icon, Menu01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@sharpening/shadcn/components/button'
import dayjs from 'dayjs'
import type { FC, ReactNode } from 'react'
import { APP_NAME } from '@/shared/constant/app'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { cn } from '@/shared/lib/utils'

type CalendarHeaderProps = {
    className?: string
    onToggleSidebar?: () => void
    actions?: ReactNode
}

export const CalendarHeader: FC<CalendarHeaderProps> = ({ className, onToggleSidebar, actions }) => {
    const { currentDate, locale, goToPrevMonth, goToNextMonth, goToToday } = useCalendar()

    const d = dayjs(currentDate)
    const title = `${locale.monthNames[d.month()]} ${d.year()}`

    return (
        <header
            data-sticky-chrome='header'
            className={cn('sticky top-0 z-30 flex h-header-mobile shrink-0 border-b border-border bg-sidebar md:h-header', className)}>
            <div role='toolbar' aria-label={locale.calendarNavigation} className='flex min-w-0 flex-1 items-stretch'>
                {onToggleSidebar && (
                    <Button
                        variant='ghost'
                        size='bar-icon'
                        aria-label={locale.openSidebar}
                        className='border-e border-border md:hidden'
                        onClick={onToggleSidebar}>
                        <HugeiconsIcon icon={Menu01Icon} aria-hidden='true' />
                    </Button>
                )}
                <span className='hidden w-rail shrink-0 items-center border-e border-border ps-3 text-sm font-semibold tracking-tight md:flex'>
                    {APP_NAME}
                </span>
                <h1 aria-live='polite' className='flex min-w-0 flex-1 items-center ps-3 text-sm font-semibold tabular-nums'>
                    <span className='truncate leading-normal'>{title}</span>
                </h1>
                <div className='flex shrink-0 items-stretch'>
                    {actions}
                    <Button variant='ghost' size='bar-sm' className='border-s border-border' onClick={goToToday} aria-label={locale.today}>
                        {locale.today}
                    </Button>
                    <Button variant='ghost' size='bar-icon' className='border-s border-border' onClick={goToPrevMonth} aria-label={locale.prevMonth}>
                        <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden='true' />
                    </Button>
                    <Button variant='ghost' size='bar-icon' className='border-s border-border' onClick={goToNextMonth} aria-label={locale.nextMonth}>
                        <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden='true' />
                    </Button>
                </div>
            </div>
        </header>
    )
}
