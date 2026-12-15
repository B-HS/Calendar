'use client'

import { POINTER_POPOVER_OFFSET_PX } from '@/shared/constant/calendar'
import { DATE_DISPLAY_FORMAT } from '@/shared/constant/date'
import { Popover, PopoverContent } from '@sharpening/shadcn/components/popover'
import dayjs from 'dayjs'
import type { FC } from 'react'
import type { CalendarEvent } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { createPointerVirtualRef } from '@/shared/lib/utils'
import { GroupSwatch } from '@/shared/ui/group-swatch'
import { PopoverAnchor } from '@/shared/ui/popover-anchor'

type CalendarEventDetailProps = {
    event: CalendarEvent | null
    anchor: { x: number; y: number } | null
    onClose: () => void
}

export const CalendarEventDetail: FC<CalendarEventDetailProps> = ({ event, anchor, onClose }) => {
    const { getGroupById, locale, selectEvent } = useCalendar()

    if (!event || !anchor) return null

    const group = getGroupById(event.groupId)
    const isSingleDay = event.startDate === event.endDate

    const dateDisplay = isSingleDay
        ? dayjs(event.startDate).format(DATE_DISPLAY_FORMAT)
        : `${dayjs(event.startDate).format(DATE_DISPLAY_FORMAT)} - ${dayjs(event.endDate).format(DATE_DISPLAY_FORMAT)}`

    const timeRange = event.startTime && event.endTime ? `${event.startTime} - ${event.endTime}` : null
    const timeDisplay = event.isAllDay ? locale.allDay : timeRange

    const statusLabel = event.status ? { confirmed: locale.confirmed, tentative: locale.tentative, cancelled: locale.cancelled }[event.status] : null

    return (
        <Popover open onOpenChange={(isOpen) => !isOpen && onClose()}>
            <PopoverAnchor virtualRef={createPointerVirtualRef(anchor)} />
            <PopoverContent
                side='bottom'
                align='start'
                sideOffset={POINTER_POPOVER_OFFSET_PX}
                aria-label={event.title}
                className='flex max-h-(--radix-popover-content-available-height) w-64 flex-col p-0'
                onOpenAutoFocus={(e) => e.preventDefault()}
                onCloseAutoFocus={(e) => e.preventDefault()}
                onEscapeKeyDown={() => selectEvent(null)}>
                <div className='flex shrink-0 items-start gap-2 border-b border-border p-3'>
                    <GroupSwatch colorClass={event.color ?? group?.color} className='mt-1' />
                    <p className='min-w-0 text-sm font-semibold wrap-anywhere'>{event.title}</p>
                </div>
                <div className='flex min-h-0 flex-col gap-1 overflow-y-auto p-3 text-xs text-muted-foreground'>
                    <p>{dateDisplay}</p>
                    {timeDisplay && <p>{timeDisplay}</p>}
                    {group && <p>{group.name}</p>}
                    {event.location && <p>{event.location}</p>}
                    {event.description && <p className='whitespace-pre-wrap wrap-anywhere'>{event.description}</p>}
                    {statusLabel && <p>{statusLabel}</p>}
                </div>
            </PopoverContent>
        </Popover>
    )
}
