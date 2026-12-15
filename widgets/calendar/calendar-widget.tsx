'use client'

import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@sharpening/shadcn/components/button'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from '@sharpening/shadcn/components/sheet'
import {
    useCalendarEvents,
    useCalendarGroups,
    useCalendarSubscription,
    useCreateEvent,
    useCreateGroup,
    useDeleteEvent,
    useDeleteGroup,
    useUpdateEvent,
    useUpdateGroup,
} from '@/entities/calendar/query'
import type { CalendarEvent, CalendarGroup } from '@/entities/calendar/types'
import { useAiProviders } from '@/entities/ai/query'
import { AiChatToggle } from '@/features/ai-chat/ai-chat-toggle'
import { AiChatSheet } from '@/widgets/ai-chat/ai-chat-sheet'
import { AiChatWidget } from '@/widgets/ai-chat/ai-chat-widget'
import { Calendar } from '@/features/calendar/calendar'
import { CalendarGrid } from '@/features/calendar/calendar-grid'
import { CalendarHeader } from '@/features/calendar/calendar-header'
import { CalendarSidebar } from '@/features/calendar/calendar-sidebar'
import { AI_PANEL_INLINE_MEDIA_QUERY } from '@/shared/constant/ai'
import { APP_NAME } from '@/shared/constant/app'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { ko } from '@/shared/lib/i18n'
import { formatDate, getMonthGridRange } from '@/shared/lib/calendar-utils'
import { CalendarExport } from '@/features/calendar/calendar-export'
import { type FC, useState } from 'react'

const SIDEBAR_INLINE_MEDIA_QUERY = '(min-width: 48rem)'

type CalendarWidgetProps = {
    today: string
    initialEvents: CalendarEvent[]
    initialGroups: CalendarGroup[]
}

export const CalendarWidget: FC<CalendarWidgetProps> = ({ today, initialEvents, initialGroups }) => {
    const [currentMonth, setCurrentMonth] = useState(today)
    const { startDate, endDate } = getMonthGridRange(currentMonth)
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const [isAiOpen, setIsAiOpen] = useState(false)
    const { data: aiProviders = [] } = useAiProviders()
    const hasAi = aiProviders.some((provider) => provider.status === 'active')
    const isAiInline = useMediaQuery(AI_PANEL_INLINE_MEDIA_QUERY)
    const isSidebarInline = useMediaQuery(SIDEBAR_INLINE_MEDIA_QUERY)
    const { data: events = initialEvents } = useCalendarEvents(startDate, endDate)
    const { data: groups = initialGroups } = useCalendarGroups()
    const { data: subscription } = useCalendarSubscription()
    const createEvent = useCreateEvent()
    const updateEvent = useUpdateEvent()
    const deleteEvent = useDeleteEvent()
    const createGroup = useCreateGroup()
    const updateGroup = useUpdateGroup()
    const deleteGroup = useDeleteGroup()
    if (isSidebarInline && isSidebarOpen) setIsSidebarOpen(false)

    const handleAddEvent = (event: Omit<CalendarEvent, 'id'>) => {
        createEvent.mutate(event)
    }

    const handleUpdateEvent = (id: string, updates: Partial<CalendarEvent>) => {
        updateEvent.mutate({ uid: id, input: updates })
    }

    const handleDeleteEvent = (id: string) => {
        deleteEvent.mutate(id)
    }

    const handleToggleGroupVisibility = (groupId: string) => {
        const group = groups.find((g) => g.id === groupId)
        if (group) {
            updateGroup.mutate({ id: groupId, input: { isVisible: !group.visible } })
        }
    }

    const handleMoveEventToGroup = (eventId: string, groupId: string) => {
        updateEvent.mutate({ uid: eventId, input: { groupId } })
    }

    const handleCreateGroup = (input: { name: string; color: string }) => {
        createGroup.mutate(input)
    }

    const handleUpdateGroup = (id: string, input: { name?: string; color?: string }) => {
        updateGroup.mutate({ id, input })
    }

    const handleDeleteGroup = (id: string) => {
        deleteGroup.mutate(id)
    }

    const handleMonthChange = (date: Date) => {
        setCurrentMonth(formatDate(date))
    }

    return (
        <Calendar
            events={events}
            groups={groups}
            locale={ko}
            today={today}
            onAddEvent={handleAddEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onToggleGroupVisibility={handleToggleGroupVisibility}
            onMoveEventToGroup={handleMoveEventToGroup}
            onCreateGroup={handleCreateGroup}
            onUpdateGroup={handleUpdateGroup}
            onDeleteGroup={handleDeleteGroup}
            onMonthChange={handleMonthChange}
            className='h-dvh flex-col'>
            <CalendarHeader
                onToggleSidebar={() => setIsSidebarOpen(true)}
                actions={hasAi ? <AiChatToggle isOpen={isAiOpen} onToggle={() => setIsAiOpen((prev) => !prev)} /> : null}
            />
            <div className='flex min-h-0 flex-1'>
                <CalendarSidebar className='hidden w-rail border-e border-sidebar-border md:flex'>
                    {subscription && (
                        <CalendarExport
                            icsUrl={subscription.icsUrl}
                            caldavUrl={subscription.caldavUrl}
                            caldavToken={subscription.token}
                            subscriptionName={subscription.name}
                        />
                    )}
                </CalendarSidebar>
                <main className='relative flex min-w-0 flex-1 flex-col bg-card after:pointer-events-none after:absolute after:inset-0 after:z-40 after:hidden after:border after:border-ring has-[>[role=grid]:focus-visible]:after:block'>
                    <CalendarGrid />
                </main>
                {hasAi && isAiOpen && isAiInline && <AiChatWidget today={today} layout='inline' onClose={() => setIsAiOpen(false)} />}
            </div>
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
                <SheetContent
                    side='left'
                    hasCloseButton={false}
                    aria-describedby={undefined}
                    className='w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground md:hidden'>
                    <SheetHeader className='h-sub-bar shrink-0 flex-row items-center justify-between gap-2 border-b border-sidebar-border py-0 ps-3 pe-0'>
                        <SheetTitle className='min-w-0 truncate leading-normal'>{APP_NAME}</SheetTitle>
                        <SheetClose asChild>
                            <Button variant='ghost' size='bar-icon' aria-label={ko.close} className='border-s border-sidebar-border'>
                                <HugeiconsIcon icon={Cancel01Icon} aria-hidden='true' />
                            </Button>
                        </SheetClose>
                    </SheetHeader>
                    <CalendarSidebar className='min-h-0 w-full flex-1' />
                </SheetContent>
            </Sheet>
            {hasAi && !isAiInline && <AiChatSheet open={isAiOpen} onOpenChange={setIsAiOpen} today={today} />}
        </Calendar>
    )
}
