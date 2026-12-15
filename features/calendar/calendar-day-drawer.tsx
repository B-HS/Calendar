'use client'

import { DATE_DISPLAY_FORMAT } from '@/shared/constant/date'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@sharpening/shadcn/components/drawer'
import { Empty } from '@sharpening/shadcn/components/empty'
import { Item } from '@sharpening/shadcn/components/item'
import dayjs from 'dayjs'
import type { FC } from 'react'

import type { CalendarEvent } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { GroupSwatch } from '@/shared/ui/group-swatch'

type CalendarDayDrawerProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    date: string
    events: CalendarEvent[]
}

export const CalendarDayDrawer: FC<CalendarDayDrawerProps> = ({ open, onOpenChange, date, events }) => {
    const { getGroupById, locale } = useCalendar()

    return (
        <Drawer open={open} onOpenChange={onOpenChange}>
            <DrawerContent aria-describedby={undefined} className='sm:mx-auto sm:max-w-xl sm:border-x'>
                <DrawerHeader>
                    <DrawerTitle>{dayjs(date).format(DATE_DISPLAY_FORMAT)}</DrawerTitle>
                </DrawerHeader>
                <div className='min-h-0 flex-1 overflow-y-auto'>
                    {events.map((event) => {
                        const group = getGroupById(event.groupId)
                        return (
                            <Item
                                key={event.id}
                                title={event.title}
                                leading={<GroupSwatch colorClass={group?.color} />}
                                trailing={group && <span className='text-2xs text-muted-foreground'>{group.name}</span>}
                                className='hover:bg-card [&_p]:whitespace-normal [&_p]:wrap-anywhere'
                            />
                        )
                    })}
                    {events.length === 0 && <Empty title={locale.noEvents} className='min-h-32' />}
                </div>
            </DrawerContent>
        </Drawer>
    )
}
