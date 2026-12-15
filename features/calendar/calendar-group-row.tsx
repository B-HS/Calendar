'use client'

import { Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@sharpening/shadcn/components/context-menu'
import type { FC } from 'react'
import type { CalendarGroup } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { cn } from '@/shared/lib/utils'
import { GroupSwatch } from '@/shared/ui/group-swatch'

type CalendarGroupRowProps = {
    group: CalendarGroup
    onToggle: (id: string) => void
    onEdit: (group: CalendarGroup) => void
    onDelete: (group: CalendarGroup) => void
}

export const CalendarGroupRow: FC<CalendarGroupRowProps> = ({ group, onToggle, onEdit, onDelete }) => {
    const { locale } = useCalendar()

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild>
                <button
                    type='button'
                    role='checkbox'
                    aria-checked={group.visible}
                    aria-label={group.name}
                    data-group-id={group.id}
                    onClick={() => onToggle(group.id)}
                    className='flex h-7 w-full items-center gap-2 px-3 text-start text-xs leading-none hover:bg-sidebar-accent/70 focus-visible:-outline-offset-1'>
                    <span
                        aria-hidden='true'
                        className={cn(
                            'flex size-3.5 shrink-0 items-center justify-center rounded-[var(--sp-radius-control)] border',
                            group.visible ? 'border-primary bg-primary text-primary-foreground' : 'border-input',
                        )}>
                        {group.visible && <HugeiconsIcon icon={Tick02Icon} className='size-3' strokeWidth={2.5} />}
                    </span>
                    <GroupSwatch colorClass={group.color} />
                    <span className={cn('min-w-0 truncate leading-normal', !group.visible && 'text-muted-foreground')}>{group.name}</span>
                </button>
            </ContextMenuTrigger>
            <ContextMenuContent>
                <ContextMenuItem onSelect={() => onEdit(group)}>{locale.editGroup}</ContextMenuItem>
                <ContextMenuItem onSelect={() => onDelete(group)} className='text-destructive focus:bg-destructive/10 focus:text-destructive'>
                    {locale.deleteGroup}
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>
    )
}
