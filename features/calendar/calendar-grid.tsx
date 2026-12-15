'use client'

import {
    COLUMN_WIDTH_PERCENT,
    DAYS_IN_WEEK,
    EVENT_TINT_OPACITY_CLASS,
    MAX_VISIBLE_LANES,
    POINTER_SENSOR_DISTANCE,
    TOUCH_SENSOR_DELAY,
    TOUCH_SENSOR_TOLERANCE,
} from '@/shared/constant/calendar'
import { GROUP_COLOR_FALLBACK } from '@/shared/constant/color'
import { DATE_FORMAT } from '@/shared/constant/date'
import { cn } from '@/shared/lib/utils'
import type { DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core'
import { DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useSensor, useSensors } from '@dnd-kit/core'
import { Button } from '@sharpening/shadcn/components/button'
import dayjs from 'dayjs'
import { type FC, type MouseEvent, useRef, useState } from 'react'
import { formatDate } from '@/shared/lib/calendar-utils'
import type { CalendarDragData, CalendarDropData, CalendarEvent, MovePreview, ResizePreview } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { CalendarCell } from './calendar-cell'
import { CalendarEventContextMenu } from './calendar-context-menu'
import { CalendarDayDrawer } from './calendar-day-drawer'
import { CalendarDeleteDialog } from './calendar-delete-dialog'
import { CalendarEventBar, EVENT_GAP, EVENT_HEIGHT } from './calendar-event'
import { CalendarEventDetail } from './calendar-event-detail'
import { CalendarEventEditPopover } from './calendar-event-edit-popover'
import { CalendarEventForm } from './calendar-event-form'

type CalendarGridProps = {
    className?: string
}

export const CalendarGrid: FC<CalendarGridProps> = ({ className }) => {
    const gridRef = useRef<HTMLDivElement>(null)
    const { weekRows, locale, getGroupById, selectedEventId, selectEvent, selectedDate, selectDate, deleteEvent, updateEvent, events } = useCalendar()

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: POINTER_SENSOR_DISTANCE } }),
        useSensor(TouchSensor, { activationConstraint: { delay: TOUCH_SENSOR_DELAY, tolerance: TOUCH_SENSOR_TOLERANCE } }),
    )

    const [draggedEvent, setDraggedEvent] = useState<CalendarEvent | null>(null)
    const [resizePreview, setResizePreview] = useState<ResizePreview>(null)
    const [movePreview, setMovePreview] = useState<MovePreview>(null)
    const [formOpen, setFormOpen] = useState(false)
    const [formDate, setFormDate] = useState<string>('')
    const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
    const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null)
    const [detailAnchor, setDetailAnchor] = useState<{ x: number; y: number } | null>(null)
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [drawerDate, setDrawerDate] = useState<string>('')
    const [drawerEvents, setDrawerEvents] = useState<CalendarEvent[]>([])
    const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null)
    const [editAnchor, setEditAnchor] = useState<{ x: number; y: number } | null>(null)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [deletingEventId, setDeletingEventId] = useState<string | null>(null)

    const getResizePreviewForWeek = (weekIndex: number): { startCol: number; span: number; lane: number } | null => {
        if (!resizePreview) return null
        const { edge, originalLane, sourceWeekIndex, sourceStartCol, sourceSpan, targetWeekIndex, targetDayIndex } = resizePreview
        const origEndCol = sourceStartCol + sourceSpan - 1
        const weekOffset = targetWeekIndex - sourceWeekIndex
        const targetAbsoluteDay = targetDayIndex + weekOffset * 7
        let newStartCol = edge === 'start' ? targetAbsoluteDay : sourceStartCol
        let newEndCol = edge === 'start' ? origEndCol : targetAbsoluteDay
        if (newStartCol > newEndCol) [newStartCol, newEndCol] = [newEndCol, newStartCol]
        const weekStartAbsolute = (weekIndex - sourceWeekIndex) * 7
        if (newEndCol < weekStartAbsolute || newStartCol > weekStartAbsolute + 6) return null
        const clampedStart = Math.max(0, newStartCol - weekStartAbsolute)
        const clampedEnd = Math.min(6, newEndCol - weekStartAbsolute)
        return { startCol: clampedStart, span: clampedEnd - clampedStart + 1, lane: originalLane }
    }

    const getMinHeight = (weekIndex: number) => {
        const row = weekRows[weekIndex]
        if (!row) return 100
        let maxLane = 0
        for (const layout of row.layouts) maxLane = Math.max(maxLane, layout.lane)
        const hasOverflow = Object.values(row.overflowByDay).some((v) => v.length > 0)
        if (hasOverflow) maxLane = Math.max(maxLane, MAX_VISIBLE_LANES - 1)
        return Math.max(100, 28 + (maxLane + 1) * (EVENT_HEIGHT + EVENT_GAP))
    }

    const focusGrid = () => gridRef.current?.focus({ preventScroll: true })

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return
        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedEventId) {
            e.preventDefault()
            focusGrid()
            setDetailEvent(null)
            setDeletingEventId(selectedEventId)
            setDeleteDialogOpen(true)
        }
        if (e.key === 'Escape') {
            selectEvent(null)
            setDetailEvent(null)
        }
        if (selectedDate && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault()
            const d = dayjs(selectedDate)
            const next =
                e.key === 'ArrowLeft'
                    ? d.subtract(1, 'day')
                    : e.key === 'ArrowRight'
                      ? d.add(1, 'day')
                      : e.key === 'ArrowUp'
                        ? d.subtract(7, 'day')
                        : d.add(7, 'day')
            selectDate(next.format(DATE_FORMAT))
        }
        if (e.key === 'Enter' && selectedDate && !selectedEventId) {
            e.preventDefault()
            setEditingEvent(null)
            setFormDate(selectedDate)
            setFormOpen(true)
        }
    }

    const handleCellDoubleClick = (date: string) => {
        setEditingEvent(null)
        setFormDate(date)
        setFormOpen(true)
    }

    const handleEventDoubleClick = (e: MouseEvent, event: CalendarEvent) => {
        e.stopPropagation()
        setDetailAnchor({ x: e.clientX, y: e.clientY })
        setDetailEvent(event)
    }

    const handleEventEdit = (event: CalendarEvent, anchor: { x: number; y: number }) => {
        setEditEvent(event)
        setEditAnchor(anchor)
    }

    const handleEventDelete = (id: string) => {
        setDeletingEventId(id)
        setDeleteDialogOpen(true)
    }

    const handleDetailClose = () => {
        setDetailEvent(null)
        focusGrid()
    }

    const handleEditClose = () => {
        setEditEvent(null)
        setEditAnchor(null)
        focusGrid()
    }

    const handleShowMore = (date: string, evts: CalendarEvent[]) => {
        setDrawerDate(date)
        setDrawerEvents(evts)
        setDrawerOpen(true)
    }

    const handleConfirmDelete = () => {
        if (deletingEventId) {
            deleteEvent(deletingEventId)
            setDeletingEventId(null)
        }
        setDeleteDialogOpen(false)
    }

    const handleDragStart = (e: DragStartEvent) => {
        const data = e.active.data.current as CalendarDragData | undefined
        if (!data) return
        selectEvent(data.event.id)

        if (data.dragType === 'resize') {
            setResizePreview({
                event: data.event,
                edge: data.edge,
                originalLane: data.lane,
                sourceWeekIndex: data.weekIndex,
                sourceStartCol: data.startCol,
                sourceSpan: data.span,
                targetWeekIndex: data.weekIndex,
                targetDayIndex: data.edge === 'start' ? data.startCol : data.startCol + data.span - 1,
            })
        } else {
            const { event, startCol, weekIndex } = data
            const eventTotalDays = dayjs(event.endDate).diff(dayjs(event.startDate), 'day') + 1
            const activatorEvt = e.activatorEvent as PointerEvent
            const weekRow = (activatorEvt.target as HTMLElement).closest('[data-week-row]')
            let grabOffset = 0
            if (weekRow) {
                const gridRect = weekRow.getBoundingClientRect()
                const cellWidth = gridRect.width / 7
                const clickedCol = Math.floor((activatorEvt.clientX - gridRect.left) / cellWidth)
                grabOffset = Math.max(0, Math.min(clickedCol - startCol, eventTotalDays - 1))
            }
            setDraggedEvent(event)
            setMovePreview({ event, eventTotalDays, grabOffset, targetWeekIndex: weekIndex, targetDayIndex: startCol + grabOffset })
        }
    }

    const handleDragOver = (e: DragOverEvent) => {
        const target = e.over?.data.current as CalendarDropData | undefined
        if (!target) return
        if (resizePreview) {
            setResizePreview((prev) => (prev ? { ...prev, targetWeekIndex: target.weekIndex, targetDayIndex: target.dayIndex } : null))
        }
        if (movePreview) {
            setMovePreview((prev) => (prev ? { ...prev, targetWeekIndex: target.weekIndex, targetDayIndex: target.dayIndex } : null))
        }
    }

    const handleDragEnd = (e: DragEndEvent) => {
        const { over, active } = e
        const sourceData = active.data.current as CalendarDragData | undefined
        const targetData = over?.data.current as CalendarDropData | undefined

        if (sourceData && targetData) {
            const sourceEvent = sourceData.event
            const sourceWeekIndex = sourceData.weekIndex
            const clickedCol = sourceData.startCol
            const targetDayIndex = targetData.dayIndex
            const targetWeekIndex = targetData.weekIndex

            if (sourceData.dragType === 'resize') {
                const edge = sourceData.edge
                const position = { startCol: sourceData.startCol, span: sourceData.span }
                const edgeCol = edge === 'start' ? position.startCol : position.startCol + position.span - 1
                const resizeOffset = targetDayIndex - edgeCol + (targetWeekIndex - sourceWeekIndex) * 7
                if (resizeOffset !== 0) {
                    if (edge === 'start') {
                        const newStart = dayjs(sourceEvent.startDate).add(resizeOffset, 'day').format(DATE_FORMAT)
                        if (newStart <= sourceEvent.endDate) updateEvent(sourceEvent.id, { startDate: newStart, isAllDay: sourceEvent.isAllDay })
                    } else {
                        const newEnd = dayjs(sourceEvent.endDate).add(resizeOffset, 'day').format(DATE_FORMAT)
                        if (newEnd >= sourceEvent.startDate) updateEvent(sourceEvent.id, { endDate: newEnd, isAllDay: sourceEvent.isAllDay })
                    }
                }
            } else {
                const grabOffset = movePreview?.grabOffset ?? 0
                const dropAbsoluteStart = targetDayIndex - grabOffset + (targetWeekIndex - sourceWeekIndex) * 7
                const dayDelta = dropAbsoluteStart - clickedCol
                if (dayDelta !== 0) {
                    const newStart = dayjs(sourceEvent.startDate).add(dayDelta, 'day').format(DATE_FORMAT)
                    const newEnd = dayjs(sourceEvent.endDate).add(dayDelta, 'day').format(DATE_FORMAT)
                    updateEvent(sourceEvent.id, { startDate: newStart, endDate: newEnd, isAllDay: sourceEvent.isAllDay })
                }
            }
        }

        setDraggedEvent(null)
        setMovePreview(null)
        setResizePreview(null)
    }

    const handleDragCancel = () => {
        setDraggedEvent(null)
        setMovePreview(null)
        setResizePreview(null)
    }

    const draggedColorClass = getGroupById(draggedEvent?.groupId)?.color ?? GROUP_COLOR_FALLBACK

    return (
        <DndContext
            id='calendar-dnd'
            sensors={sensors}
            collisionDetection={pointerWithin}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}>
            <div
                ref={gridRef}
                role='grid'
                aria-label={locale.calendarGrid}
                className={cn('flex min-h-0 flex-1 flex-col overflow-auto outline-none', className)}
                tabIndex={0}
                onKeyDown={handleKeyDown}>
                <div role='row' className='sticky top-0 z-30 grid h-8 shrink-0 grid-cols-7 border-b border-border bg-card md:h-sub-bar'>
                    {locale.weekdays.map((day, i) => (
                        <div
                            key={day}
                            role='columnheader'
                            className={cn(
                                'flex items-center justify-center border-e border-border text-2xs font-medium text-muted-foreground last:border-e-0',
                                i === 0 && 'text-destructive',
                                i === DAYS_IN_WEEK - 1 && 'text-info',
                            )}>
                            {day}
                        </div>
                    ))}
                </div>

                <div className='flex flex-1 flex-col'>
                    {weekRows.map((row, wi) => (
                        <div
                            key={wi}
                            role='row'
                            data-week-row
                            className='relative grid flex-1 grid-cols-7'
                            style={{ minHeight: `${getMinHeight(wi)}px` }}>
                            {row.days.map((date, di) => (
                                <CalendarCell
                                    key={di}
                                    date={date}
                                    dayIndex={di}
                                    weekIndex={wi}
                                    onDoubleClick={handleCellDoubleClick}
                                    onShowMore={handleShowMore}
                                    overflowEvents={row.overflowByDay[di] ?? []}
                                />
                            ))}

                            <div className='pointer-events-none absolute inset-x-0 top-7 bottom-0 overflow-hidden'>
                                {row.layouts.map((layout) => (
                                    <CalendarEventContextMenu
                                        key={`${layout.event.id}-${wi}`}
                                        event={layout.event}
                                        onEdit={handleEventEdit}
                                        onDelete={handleEventDelete}
                                        onRestoreFocus={focusGrid}>
                                        <div className='pointer-events-auto'>
                                            <CalendarEventBar
                                                event={layout.event}
                                                group={getGroupById(layout.event.groupId)}
                                                startCol={layout.startCol}
                                                span={layout.span}
                                                lane={layout.lane}
                                                isStart={layout.isStart}
                                                isEnd={layout.isEnd}
                                                weekIndex={wi}
                                                onContextMenu={(event) => selectEvent(event.id)}
                                                onDoubleClick={handleEventDoubleClick}
                                            />
                                        </div>
                                    </CalendarEventContextMenu>
                                ))}

                                {row.days.map((date, di) => {
                                    const overflow = row.overflowByDay[di]
                                    if (!overflow || overflow.length === 0) return null
                                    const dateStr = formatDate(date)
                                    return (
                                        <Button
                                            key={`more-${di}`}
                                            variant='ghost'
                                            size='xs'
                                            className='pointer-events-auto absolute z-20 min-w-0 justify-start overflow-hidden px-1.5 text-muted-foreground'
                                            style={{
                                                top: `${(MAX_VISIBLE_LANES - 1) * (EVENT_HEIGHT + EVENT_GAP)}px`,
                                                left: `calc(${di} * ${COLUMN_WIDTH_PERCENT}% + 1px)`,
                                                width: `calc(${COLUMN_WIDTH_PERCENT}% - 2px)`,
                                                height: `${EVENT_HEIGHT}px`,
                                            }}
                                            onClick={() => {
                                                const allDayEvents = events.filter((ev) => ev.startDate <= dateStr && ev.endDate >= dateStr)
                                                handleShowMore(dateStr, allDayEvents)
                                            }}>
                                            <span className='truncate leading-normal'>{locale.more(overflow.length)}</span>
                                        </Button>
                                    )
                                })}

                                {resizePreview &&
                                    (() => {
                                        const previewPos = getResizePreviewForWeek(wi)
                                        if (!previewPos) return null
                                        const colorClass = getGroupById(resizePreview.event.groupId)?.color ?? GROUP_COLOR_FALLBACK
                                        return (
                                            <div
                                                className='pointer-events-none absolute z-20 overflow-hidden rounded-[var(--sp-radius-control)] border border-signal'
                                                style={{
                                                    top: `${previewPos.lane * (EVENT_HEIGHT + EVENT_GAP)}px`,
                                                    left: `calc(${previewPos.startCol} * ${COLUMN_WIDTH_PERCENT}% + 1px)`,
                                                    width: `calc(${previewPos.span} * ${COLUMN_WIDTH_PERCENT}% - 2px)`,
                                                    height: `${EVENT_HEIGHT}px`,
                                                }}>
                                                <div className={cn('absolute inset-0 opacity-30', colorClass)} />
                                                <div
                                                    className={cn(
                                                        'absolute inset-y-1 w-px bg-foreground',
                                                        resizePreview.edge === 'start' ? 'inset-s-1' : 'inset-e-1',
                                                    )}
                                                />
                                            </div>
                                        )
                                    })()}
                            </div>
                        </div>
                    ))}
                </div>

                <DragOverlay dropAnimation={null}>
                    {draggedEvent ? (
                        <div
                            className='relative isolate flex cursor-grabbing items-center overflow-hidden rounded-[var(--sp-radius-control)] border border-border bg-popover ps-2.5 pe-1.5 text-xs font-medium text-foreground'
                            style={{ height: `${EVENT_HEIGHT}px`, minWidth: '120px' }}>
                            <span
                                aria-hidden='true'
                                className={cn('pointer-events-none absolute inset-0 -z-10', EVENT_TINT_OPACITY_CLASS, draggedColorClass)}
                            />
                            <span aria-hidden='true' className={cn('pointer-events-none absolute inset-y-0 inset-s-0 w-1', draggedColorClass)} />
                            <span className='truncate'>{draggedEvent.title}</span>
                        </div>
                    ) : null}
                </DragOverlay>

                <CalendarEventForm open={formOpen} onOpenChange={setFormOpen} defaultDate={formDate} editingEvent={editingEvent} />
                <CalendarEventDetail event={detailEvent} anchor={detailAnchor} onClose={handleDetailClose} />
                <CalendarDayDrawer open={drawerOpen} onOpenChange={setDrawerOpen} date={drawerDate} events={drawerEvents} />
                <CalendarEventEditPopover event={editEvent} anchor={editAnchor} onClose={handleEditClose} />
                <CalendarDeleteDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} onConfirm={handleConfirmDelete} />
            </div>
        </DndContext>
    )
}
