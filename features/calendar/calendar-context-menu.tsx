'use client'

import { Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuSeparator,
    ContextMenuTrigger,
} from '@sharpening/shadcn/components/context-menu'
import { type FC, type MouseEvent, type ReactElement, useRef } from 'react'
import type { CalendarEvent } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { GroupSwatch } from '@/shared/ui/group-swatch'

type CalendarEventContextMenuProps = {
    event: CalendarEvent
    onEdit: (event: CalendarEvent, anchor: { x: number; y: number }) => void
    onDelete: (id: string) => void
    onRestoreFocus: () => void
    children: ReactElement
}

const DESTRUCTIVE_ITEM_CLASS = 'text-destructive focus:bg-destructive/10 focus:text-destructive'

export const CalendarEventContextMenu: FC<CalendarEventContextMenuProps> = ({ event, onEdit, onDelete, onRestoreFocus, children }) => {
    const anchorRef = useRef({ x: 0, y: 0 })
    const closeActionRef = useRef<'edit' | 'delete' | null>(null)
    const { locale, groups, moveEventToGroup, selectEvent } = useCalendar()

    const handleTriggerPointer = (e: MouseEvent) => {
        anchorRef.current = { x: e.clientX, y: e.clientY }
    }

    const handleCloseAutoFocus = (e: Event) => {
        e.preventDefault()
        const closeAction = closeActionRef.current
        closeActionRef.current = null
        if (closeAction === 'edit') return
        onRestoreFocus()
        if (closeAction === 'delete') onDelete(event.id)
    }

    const handleEditSelect = () => {
        closeActionRef.current = 'edit'
        onEdit(event, anchorRef.current)
    }

    const handleDeleteSelect = () => {
        closeActionRef.current = 'delete'
    }

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild onContextMenu={handleTriggerPointer} onPointerDown={handleTriggerPointer}>
                {children}
            </ContextMenuTrigger>
            <ContextMenuContent
                className='max-h-(--radix-context-menu-content-available-height) w-56 overflow-y-auto'
                onCloseAutoFocus={handleCloseAutoFocus}
                onEscapeKeyDown={() => selectEvent(null)}>
                <ContextMenuLabel>{locale.moveToGroup}</ContextMenuLabel>
                {groups.map((group) => (
                    <ContextMenuItem key={group.id} disabled={group.id === event.groupId} onSelect={() => moveEventToGroup(event.id, group.id)}>
                        <GroupSwatch colorClass={group.color} className='size-2' />
                        <span className='min-w-0 truncate leading-normal'>{group.name}</span>
                        {group.id === event.groupId && <HugeiconsIcon icon={Tick02Icon} aria-hidden='true' className='ms-auto' />}
                    </ContextMenuItem>
                ))}
                <ContextMenuSeparator />
                <ContextMenuItem onSelect={handleEditSelect}>{locale.editEvent}</ContextMenuItem>
                <ContextMenuItem className={DESTRUCTIVE_ITEM_CLASS} onSelect={handleDeleteSelect}>
                    {locale.deleteEvent}
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>
    )
}
