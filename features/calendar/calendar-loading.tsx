'use client'

import { Skeleton } from '@sharpening/shadcn/components/skeleton'
import type { FC } from 'react'
import { DAYS_IN_WEEK, WEEKS_IN_GRID } from '@/shared/constant/calendar'
import { cn } from '@/shared/lib/utils'

const SIDEBAR_SKELETON_ROWS = 6

export const CalendarLoading: FC = () => (
    <div className='flex h-dvh flex-col overflow-hidden'>
        <div className='flex h-header-mobile shrink-0 border-b border-border bg-sidebar md:h-header'>
            <div className='w-10 shrink-0 border-e border-border md:hidden' />
            <div className='hidden w-rail shrink-0 items-center border-e border-border ps-3 md:flex'>
                <Skeleton className='h-3 w-20' />
            </div>
            <div className='flex min-w-0 flex-1 items-center ps-3'>
                <Skeleton className='h-3 w-24' />
            </div>
            <div className='w-10 shrink-0 border-s border-border' />
            <div className='w-10 shrink-0 border-s border-border' />
            <div className='w-10 shrink-0 border-s border-border' />
        </div>
        <div className='flex min-h-0 flex-1'>
            <div className='hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar md:flex'>
                <div className='shrink-0 border-b border-sidebar-border'>
                    <div className='flex h-sub-bar items-stretch border-b border-sidebar-border'>
                        <div className='flex min-w-0 flex-1 items-center ps-3'>
                            <Skeleton className='h-3 w-16' />
                        </div>
                        <div className='w-10 shrink-0 border-s border-sidebar-border' />
                        <div className='w-10 shrink-0 border-s border-sidebar-border' />
                    </div>
                    <div className='px-3 py-2'>
                        <Skeleton className='h-48' />
                    </div>
                </div>
                <div className='flex min-h-0 flex-1 flex-col overflow-hidden'>
                    <div className='flex h-8 shrink-0 items-center ps-3'>
                        <Skeleton className='h-2.5 w-8' />
                    </div>
                    {Array.from({ length: SIDEBAR_SKELETON_ROWS }, (_, rowIndex) => (
                        <div key={rowIndex} className='flex h-7 shrink-0 items-center gap-2 px-3'>
                            <Skeleton className='size-3.5' />
                            <Skeleton className='h-3 w-24' />
                        </div>
                    ))}
                </div>
            </div>
            <div className='flex min-w-0 flex-1 flex-col bg-card'>
                <div className='grid h-8 shrink-0 grid-cols-7 border-b border-border bg-card md:h-sub-bar'>
                    {Array.from({ length: DAYS_IN_WEEK }, (_, dayIndex) => (
                        <div key={dayIndex} className='flex items-center justify-center border-e border-border last:border-e-0'>
                            <Skeleton className='h-2.5 w-4' />
                        </div>
                    ))}
                </div>
                <div className='flex min-h-0 flex-1 flex-col overflow-hidden'>
                    {Array.from({ length: WEEKS_IN_GRID }, (_, weekIndex) => (
                        <div key={weekIndex} className='grid flex-1 grid-cols-7'>
                            {Array.from({ length: DAYS_IN_WEEK }, (_, dayIndex) => (
                                <div
                                    key={dayIndex}
                                    className={cn(
                                        'min-h-[120px] border-e border-b border-border bg-card p-0.5',
                                        dayIndex === DAYS_IN_WEEK - 1 && 'border-e-0',
                                        weekIndex === WEEKS_IN_GRID - 1 && 'border-b-0',
                                    )}>
                                    <div className='flex h-6 items-center justify-end px-1'>
                                        <Skeleton className='h-3 w-4' />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    </div>
)
