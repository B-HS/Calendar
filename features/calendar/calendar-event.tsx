'use client'

import { GROUP_COLOR_FALLBACK } from '@/shared/constant/color'
import { COLUMN_WIDTH_PERCENT, EVENT_GAP, EVENT_HEIGHT, EVENT_TINT_OPACITY_CLASS } from '@/shared/constant/calendar'
import { cn } from '@/shared/lib/utils'
import { useDraggable } from '@dnd-kit/core'
import { type FC, type MouseEvent, useState } from 'react'
import type { CalendarDragMoveData, CalendarDragResizeData, CalendarEvent as CalendarEventType, CalendarGroup } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'

type CalendarEventBarProps = {
    event: CalendarEventType
    group: CalendarGroup | undefined
    startCol: number
    span: number
    lane: number
    isStart: boolean
    isEnd: boolean
    weekIndex: number
    onContextMenu: (event: CalendarEventType) => void
    onDoubleClick: (e: MouseEvent, event: CalendarEventType) => void
}

export { EVENT_GAP, EVENT_HEIGHT } from '@/shared/constant/calendar'

export const CalendarEventBar: FC<CalendarEventBarProps> = ({
    event,
    group,
    startCol,
    span,
    lane,
    isStart,
    isEnd,
    weekIndex,
    onContextMenu,
    onDoubleClick,
}) => {
    const { selectEvent, selectedEventId, locale } = useCalendar()
    const colorClass = group?.color ?? GROUP_COLOR_FALLBACK
    const isSelected = selectedEventId === event.id
    const [isOverResizeHandle, setIsOverResizeHandle] = useState(false)

    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `event-${event.id}-${weekIndex}-${startCol}`,
        data: { type: 'move', event, startCol, span, weekIndex, dragType: 'move' } satisfies CalendarDragMoveData,
        disabled: isOverResizeHandle,
    })

    const handleMouseDown = (e: MouseEvent) => {
        if (e.button !== 0) return
        selectEvent(event.id)
    }

    const style: React.CSSProperties = {
        top: `${lane * (EVENT_HEIGHT + EVENT_GAP)}px`,
        left: `calc(${startCol} * ${COLUMN_WIDTH_PERCENT}% + 1px)`,
        width: `calc(${span} * ${COLUMN_WIDTH_PERCENT}% - 2px)`,
        height: `${EVENT_HEIGHT}px`,
        opacity: isDragging ? 0.3 : 1,
    }

    return (
        <div
            ref={setNodeRef}
            {...attributes}
            {...listeners}
            role='button'
            tabIndex={0}
            aria-label={`${event.title}, ${event.startDate}${event.startDate !== event.endDate ? ` - ${event.endDate}` : ''}`}
            className={cn(
                'group absolute isolate z-10 flex cursor-grab items-center overflow-hidden bg-card px-1.5 text-xs font-medium text-foreground transition-opacity select-none focus-visible:-outline-offset-1 focus-visible:outline-ring',
                isStart && 'rounded-s-[var(--sp-radius-control)] ps-2.5',
                isEnd && 'rounded-e-[var(--sp-radius-control)]',
                isSelected && 'outline-1 -outline-offset-1 outline-signal',
                isDragging && 'cursor-grabbing',
            )}
            style={style}
            onMouseDown={handleMouseDown}
            onContextMenu={() => onContextMenu(event)}
            onDoubleClick={(e) => onDoubleClick(e, event)}>
            <span aria-hidden='true' className={cn('pointer-events-none absolute inset-0 -z-10', EVENT_TINT_OPACITY_CLASS, colorClass)} />
            {isStart && <span aria-hidden='true' className={cn('pointer-events-none absolute inset-y-0 inset-s-0 -z-10 w-1', colorClass)} />}
            {isStart && (
                <ResizeHandle
                    eventId={event.id}
                    weekIndex={weekIndex}
                    startCol={startCol}
                    span={span}
                    lane={lane}
                    type='resize-start'
                    label={locale.resizeStart}
                    event={event}
                    onHoverChange={setIsOverResizeHandle}
                />
            )}
            {isStart && (
                <span className='truncate'>
                    {!event.isAllDay && event.startTime && (
                        <span className='me-1 hidden text-muted-foreground min-[900px]:inline'>{event.startTime}</span>
                    )}
                    {event.title}
                </span>
            )}
            {isEnd && (
                <ResizeHandle
                    eventId={event.id}
                    weekIndex={weekIndex}
                    startCol={startCol}
                    span={span}
                    lane={lane}
                    type='resize-end'
                    label={locale.resizeEnd}
                    event={event}
                    onHoverChange={setIsOverResizeHandle}
                />
            )}
        </div>
    )
}

type ResizeHandleProps = {
    eventId: string
    weekIndex: number
    startCol: number
    span: number
    lane: number
    type: 'resize-start' | 'resize-end'
    label: string
    event: CalendarEventType
    onHoverChange: (isOver: boolean) => void
}

const ResizeHandle: FC<ResizeHandleProps> = ({ eventId, weekIndex, startCol, span, lane, type, label, event, onHoverChange }) => {
    const { setNodeRef, listeners, attributes } = useDraggable({
        id: `${type}-${eventId}-${weekIndex}-${startCol}`,
        data: {
            type,
            event,
            weekIndex,
            startCol,
            span,
            lane,
            edge: type === 'resize-start' ? 'start' : 'end',
            dragType: 'resize',
        } satisfies CalendarDragResizeData,
    })

    const isStartEdge = type === 'resize-start'

    return (
        <div
            ref={setNodeRef}
            className={cn(
                'absolute inset-y-0 z-20 w-2 cursor-ew-resize opacity-0 transition-opacity group-hover:opacity-50 hover:opacity-100',
                isStartEdge ? 'inset-s-0' : 'inset-e-0',
            )}
            {...listeners}
            {...attributes}
            tabIndex={-1}
            aria-label={label}
            onClick={(e) => e.stopPropagation()}
            onPointerEnter={() => onHoverChange(true)}
            onPointerLeave={() => onHoverChange(false)}>
            <div className={cn('absolute inset-y-0 my-auto h-3 w-px bg-foreground/70', isStartEdge ? 'inset-s-0.5' : 'inset-e-0.5')} />
        </div>
    )
}
