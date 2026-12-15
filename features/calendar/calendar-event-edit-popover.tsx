'use client'

import { POINTER_POPOVER_OFFSET_PX } from '@/shared/constant/calendar'
import { Button } from '@sharpening/shadcn/components/button'
import { Field, FieldError, FieldLabel } from '@sharpening/shadcn/components/field'
import { Input } from '@sharpening/shadcn/components/input'
import { Popover, PopoverContent } from '@sharpening/shadcn/components/popover'
import { RadioGroup } from '@sharpening/shadcn/components/radio-group'
import { Textarea } from '@sharpening/shadcn/components/textarea'
import { type FC, type KeyboardEvent, useState } from 'react'
import { eventFormSchema, getEventFormErrors } from '@/entities/calendar/validate'
import type { CalendarEvent } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { createPointerVirtualRef } from '@/shared/lib/utils'
import { ColorPicker } from '@/shared/ui/color-picker'
import { PopoverAnchor } from '@/shared/ui/popover-anchor'
import { SwatchRadioItem } from '@/shared/ui/swatch-radio-item'

type CalendarEventEditPopoverProps = {
    event: CalendarEvent | null
    anchor: { x: number; y: number } | null
    onClose: () => void
}

export const CalendarEventEditPopover: FC<CalendarEventEditPopoverProps> = ({ event, anchor, onClose }) => {
    if (!event || !anchor) return null
    return <CalendarEventEditPopoverInner key={event.id} event={event} anchor={anchor} onClose={onClose} />
}

const CalendarEventEditPopoverInner: FC<{ event: CalendarEvent; anchor: { x: number; y: number }; onClose: () => void }> = ({
    event,
    anchor,
    onClose,
}) => {
    const { locale, groups, updateEvent, selectEvent } = useCalendar()

    const [title, setTitle] = useState(event.title)
    const [description, setDescription] = useState(event.description ?? '')
    const [location, setLocation] = useState(event.location ?? '')
    const [startDate, setStartDate] = useState(event.startDate)
    const [endDate, setEndDate] = useState(event.endDate)
    const [groupId, setGroupId] = useState(event.groupId ?? '')
    const [color, setColor] = useState<string | undefined>(event.color)
    const [errors, setErrors] = useState<Record<string, string>>({})

    const handleSave = () => {
        const data = {
            title: title.trim(),
            description: description.trim() || undefined,
            location: location.trim() || undefined,
            startDate,
            endDate,
            groupId,
            isAllDay: event.isAllDay,
            color,
        }

        const result = eventFormSchema.safeParse(data)
        if (!result.success) {
            setErrors(getEventFormErrors(result.error.issues, locale))
            return
        }

        updateEvent(event.id, data)
        onClose()
    }

    const handleTitleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Enter') handleSave()
    }

    return (
        <Popover open onOpenChange={(isOpen) => !isOpen && onClose()}>
            <PopoverAnchor virtualRef={createPointerVirtualRef(anchor)} />
            <PopoverContent
                side='bottom'
                align='start'
                sideOffset={POINTER_POPOVER_OFFSET_PX}
                aria-label={locale.editEvent}
                className='flex max-h-(--radix-popover-content-available-height) w-76 flex-col p-0'
                onCloseAutoFocus={(e) => e.preventDefault()}
                onEscapeKeyDown={() => selectEvent(null)}>
                <div className='grid min-h-0 gap-3 overflow-y-auto p-3'>
                    <Field>
                        <FieldLabel htmlFor='edit-title' data-invalid={Boolean(errors.title)}>
                            {locale.eventTitle}
                        </FieldLabel>
                        <Input
                            id='edit-title'
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            autoFocus
                            onKeyDown={handleTitleKeyDown}
                            aria-invalid={Boolean(errors.title)}
                        />
                        <FieldError>{errors.title}</FieldError>
                    </Field>
                    <Field>
                        <FieldLabel htmlFor='edit-description' data-invalid={Boolean(errors.description)}>
                            {locale.description}
                        </FieldLabel>
                        <Textarea
                            id='edit-description'
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={2}
                            className='min-h-16 resize-none'
                            aria-invalid={Boolean(errors.description)}
                        />
                        <FieldError>{errors.description}</FieldError>
                    </Field>
                    <Field>
                        <FieldLabel htmlFor='edit-location' data-invalid={Boolean(errors.location)}>
                            {locale.location}
                        </FieldLabel>
                        <Input
                            id='edit-location'
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            aria-invalid={Boolean(errors.location)}
                        />
                        <FieldError>{errors.location}</FieldError>
                    </Field>
                    <div className='grid grid-cols-2 gap-2'>
                        <Field>
                            <FieldLabel htmlFor='edit-start' data-invalid={Boolean(errors.startDate)}>
                                {locale.startDate}
                            </FieldLabel>
                            <Input
                                id='edit-start'
                                type='date'
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                aria-invalid={Boolean(errors.startDate)}
                            />
                            <FieldError>{errors.startDate}</FieldError>
                        </Field>
                        <Field>
                            <FieldLabel htmlFor='edit-end' data-invalid={Boolean(errors.endDate)}>
                                {locale.endDate}
                            </FieldLabel>
                            <Input
                                id='edit-end'
                                type='date'
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                aria-invalid={Boolean(errors.endDate)}
                            />
                            <FieldError>{errors.endDate}</FieldError>
                        </Field>
                    </div>
                    <Field>
                        <span className='text-xs leading-none font-medium text-foreground'>{locale.group}</span>
                        <RadioGroup value={groupId} onValueChange={setGroupId} aria-label={locale.group} className='flex flex-wrap gap-1.5'>
                            {groups.map((g) => (
                                <SwatchRadioItem key={g.id} value={g.id} colorClass={g.color} label={g.name} />
                            ))}
                        </RadioGroup>
                    </Field>
                    <Field>
                        <span className='text-xs leading-none font-medium text-foreground'>{locale.colorPicker}</span>
                        <ColorPicker value={color} onChange={setColor} label={locale.colorPicker} />
                    </Field>
                </div>
                <div className='flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-muted/35 p-3 sm:flex-row sm:items-center sm:justify-end'>
                    <Button variant='ghost' size='sm' onClick={onClose}>
                        {locale.cancel}
                    </Button>
                    <Button size='sm' onClick={handleSave}>
                        {locale.save}
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    )
}
