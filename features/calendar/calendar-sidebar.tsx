'use client'

import { Add01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/shadcn/components/alert-dialog'
import { Button } from '@sharpening/shadcn/components/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/shadcn/components/dialog'
import { Input } from '@sharpening/shadcn/components/input'
import { type FC, type KeyboardEvent, type ReactNode, useRef, useState } from 'react'
import type { CalendarGroup } from '@/entities/calendar/types'
import { CalendarGroupRow } from '@/features/calendar/calendar-group-row'
import { CalendarMiniMonth } from '@/features/calendar/calendar-mini-month'
import { EVENT_COLORS } from '@/shared/constant/color'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { cn } from '@/shared/lib/utils'
import { ColorPicker } from '@/shared/ui/color-picker'

type CalendarSidebarProps = {
    className?: string
    children?: ReactNode
}

type GroupFormState = {
    mode: 'create' | 'edit'
    group?: CalendarGroup
} | null

const DEFAULT_GROUP_COLOR = EVENT_COLORS[5]

export const CalendarSidebar: FC<CalendarSidebarProps> = ({ className, children }) => {
    const { groups, locale, toggleGroupVisibility, createGroup, updateGroup, deleteGroup } = useCalendar()

    const listRef = useRef<HTMLDivElement>(null)
    const addButtonRef = useRef<HTMLButtonElement>(null)
    const restoreFocusGroupIdRef = useRef<string | null>(null)

    const [formState, setFormState] = useState<GroupFormState>(null)
    const [formName, setFormName] = useState('')
    const [formColor, setFormColor] = useState<string>(DEFAULT_GROUP_COLOR)
    const [deleteTarget, setDeleteTarget] = useState<CalendarGroup | null>(null)

    const handleOpenCreate = () => {
        restoreFocusGroupIdRef.current = null
        setFormState({ mode: 'create' })
        setFormName('')
        setFormColor(DEFAULT_GROUP_COLOR)
    }

    const handleOpenEdit = (group: CalendarGroup) => {
        restoreFocusGroupIdRef.current = group.id
        setFormState({ mode: 'edit', group })
        setFormName(group.name)
        setFormColor(group.color)
    }

    const handleOpenDelete = (group: CalendarGroup) => {
        restoreFocusGroupIdRef.current = group.id
        setDeleteTarget(group)
    }

    const handleFormSubmit = () => {
        const name = formName.trim()
        if (!name) return

        if (formState?.mode === 'create') {
            createGroup({ name, color: formColor })
        } else if (formState?.mode === 'edit' && formState.group) {
            updateGroup(formState.group.id, { name, color: formColor })
        }
        setFormState(null)
    }

    const handleConfirmDelete = () => {
        if (deleteTarget) {
            deleteGroup(deleteTarget.id)
            setDeleteTarget(null)
        }
    }

    const handleNameKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== 'Enter') return
        if (e.nativeEvent.isComposing) return
        handleFormSubmit()
    }

    const handleCloseAutoFocus = (e: Event) => {
        e.preventDefault()
        const groupId = restoreFocusGroupIdRef.current
        const row = groupId ? listRef.current?.querySelector<HTMLElement>(`[data-group-id="${CSS.escape(groupId)}"]`) : null
        ;(row ?? addButtonRef.current)?.focus()
    }

    return (
        <div className={cn('flex min-h-0 shrink-0 flex-col overflow-x-hidden overflow-y-auto bg-sidebar text-sidebar-foreground', className)}>
            <CalendarMiniMonth />
            <div className='flex min-h-28 flex-1 flex-col'>
                <div className='flex h-8 shrink-0 items-center justify-between ps-3 pe-1'>
                    <h2 className='text-2xs font-medium tracking-[0.025em] text-muted-foreground uppercase'>{locale.group}</h2>
                    <Button ref={addButtonRef} variant='ghost' size='icon-xs' aria-label={locale.newGroup} onClick={handleOpenCreate}>
                        <HugeiconsIcon icon={Add01Icon} aria-hidden='true' />
                    </Button>
                </div>
                <div ref={listRef} className='min-h-0 flex-1 overflow-x-hidden overflow-y-auto'>
                    <div className='flex flex-col pb-2'>
                        {groups.map((group) => (
                            <CalendarGroupRow
                                key={group.id}
                                group={group}
                                onToggle={toggleGroupVisibility}
                                onEdit={handleOpenEdit}
                                onDelete={handleOpenDelete}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <Dialog open={formState !== null} onOpenChange={(open) => !open && setFormState(null)}>
                <DialogContent className='max-w-sm' aria-describedby={undefined} onCloseAutoFocus={handleCloseAutoFocus}>
                    <DialogHeader>
                        <DialogTitle>{formState?.mode === 'edit' ? locale.editGroup : locale.newGroup}</DialogTitle>
                    </DialogHeader>
                    <div className='grid gap-4 p-4'>
                        <Input
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            placeholder={locale.groupName}
                            aria-label={locale.groupName}
                            autoFocus
                            onKeyDown={handleNameKeyDown}
                        />
                        <ColorPicker value={formColor} onChange={setFormColor} label={locale.colorPicker} />
                    </div>
                    <DialogFooter>
                        <Button variant='ghost' size='sm' onClick={() => setFormState(null)}>
                            {locale.cancel}
                        </Button>
                        <Button size='sm' onClick={handleFormSubmit}>
                            {locale.save}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <AlertDialogContent className='max-w-sm' onCloseAutoFocus={handleCloseAutoFocus}>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{locale.deleteGroupConfirmTitle}</AlertDialogTitle>
                        <AlertDialogDescription>{locale.deleteGroupConfirmDescription}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{locale.cancel}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete}>{locale.delete}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {children}
        </div>
    )
}
