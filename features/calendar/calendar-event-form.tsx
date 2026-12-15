'use client'

import { DEFAULT_END_TIME, DEFAULT_START_TIME } from '@/shared/constant/date'
import { Button } from '@sharpening/shadcn/components/button'
import { Checkbox } from '@sharpening/shadcn/components/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/shadcn/components/dialog'
import { Field, FieldError, FieldLabel } from '@sharpening/shadcn/components/field'
import { Input } from '@sharpening/shadcn/components/input'
import { Label } from '@sharpening/shadcn/components/label'
import { NativeSelect } from '@sharpening/shadcn/components/native-select'
import { Textarea } from '@sharpening/shadcn/components/textarea'
import { type FC, useState } from 'react'
import { eventFormSchema, getEventFormErrors } from '@/entities/calendar/validate'
import type { CalendarEvent } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { ColorPicker } from '@/shared/ui/color-picker'

type CalendarEventFormProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    defaultDate: string
    editingEvent: CalendarEvent | null
}

export const CalendarEventForm: FC<CalendarEventFormProps> = ({ open, onOpenChange, defaultDate, editingEvent }) => {
    if (!open) return null
    return (
        <CalendarEventFormInner
            key={editingEvent?.id ?? `new-${defaultDate}`}
            onOpenChange={onOpenChange}
            defaultDate={defaultDate}
            editingEvent={editingEvent}
        />
    )
}

type CalendarEventFormInnerProps = {
    onOpenChange: (open: boolean) => void
    defaultDate: string
    editingEvent: CalendarEvent | null
}

const CalendarEventFormInner: FC<CalendarEventFormInnerProps> = ({ onOpenChange, defaultDate, editingEvent }) => {
    const { locale, groups, addEvent, updateEvent } = useCalendar()

    const [title, setTitle] = useState(editingEvent?.title ?? '')
    const [description, setDescription] = useState(editingEvent?.description ?? '')
    const [location, setLocation] = useState(editingEvent?.location ?? '')
    const [startDate, setStartDate] = useState(editingEvent?.startDate ?? defaultDate)
    const [endDate, setEndDate] = useState(editingEvent?.endDate ?? defaultDate)
    const [startTime, setStartTime] = useState(editingEvent?.startTime ?? DEFAULT_START_TIME)
    const [endTime, setEndTime] = useState(editingEvent?.endTime ?? DEFAULT_END_TIME)
    const [groupId, setGroupId] = useState(editingEvent?.groupId ?? groups[0]?.id ?? '')
    const [isAllDay, setIsAllDay] = useState(editingEvent?.isAllDay ?? true)
    const [color, setColor] = useState<string | undefined>(editingEvent?.color)
    const [errors, setErrors] = useState<Record<string, string>>({})

    const handleSubmit = () => {
        const data = {
            title: title.trim(),
            description: description.trim() || undefined,
            location: location.trim() || undefined,
            startDate,
            endDate,
            startTime: isAllDay ? undefined : startTime,
            endTime: isAllDay ? undefined : endTime,
            groupId: groupId || undefined,
            isAllDay,
            color,
        }

        const result = eventFormSchema.safeParse(data)
        if (!result.success) {
            setErrors(getEventFormErrors(result.error.issues, locale))
            return
        }

        if (editingEvent) {
            updateEvent(editingEvent.id, data)
        } else {
            addEvent(data)
        }
        onOpenChange(false)
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>{editingEvent ? locale.editEvent : locale.newEvent}</DialogTitle>
                </DialogHeader>
                <div className='grid min-h-0 gap-4 overflow-y-auto p-4'>
                    <Field>
                        <FieldLabel htmlFor='event-title' data-invalid={Boolean(errors.title)}>
                            {locale.eventTitle}
                        </FieldLabel>
                        <Input
                            id='event-title'
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={locale.newEvent}
                            aria-invalid={Boolean(errors.title)}
                        />
                        <FieldError>{errors.title}</FieldError>
                    </Field>

                    <Field>
                        <FieldLabel htmlFor='event-description' data-invalid={Boolean(errors.description)}>
                            {locale.description}
                        </FieldLabel>
                        <Textarea
                            id='event-description'
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={2}
                            className='min-h-16 resize-none'
                            aria-invalid={Boolean(errors.description)}
                        />
                        <FieldError>{errors.description}</FieldError>
                    </Field>

                    <Field>
                        <FieldLabel htmlFor='event-location' data-invalid={Boolean(errors.location)}>
                            {locale.location}
                        </FieldLabel>
                        <Input
                            id='event-location'
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            aria-invalid={Boolean(errors.location)}
                        />
                        <FieldError>{errors.location}</FieldError>
                    </Field>

                    <Label className='w-fit gap-2'>
                        <Checkbox checked={isAllDay} onCheckedChange={(v) => setIsAllDay(v === true)} />
                        {locale.allDay}
                    </Label>

                    <div className='grid grid-cols-2 gap-3'>
                        <Field>
                            <FieldLabel htmlFor='event-start' data-invalid={Boolean(errors.startDate)}>
                                {locale.startDate}
                            </FieldLabel>
                            <Input
                                id='event-start'
                                type='date'
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                aria-invalid={Boolean(errors.startDate)}
                            />
                            <FieldError>{errors.startDate}</FieldError>
                        </Field>
                        <Field>
                            <FieldLabel htmlFor='event-end' data-invalid={Boolean(errors.endDate)}>
                                {locale.endDate}
                            </FieldLabel>
                            <Input
                                id='event-end'
                                type='date'
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                aria-invalid={Boolean(errors.endDate)}
                            />
                            <FieldError>{errors.endDate}</FieldError>
                        </Field>
                    </div>

                    {!isAllDay && (
                        <div className='grid grid-cols-2 gap-3'>
                            <Field>
                                <FieldLabel htmlFor='event-start-time' data-invalid={Boolean(errors.startTime)}>
                                    {locale.startTime}
                                </FieldLabel>
                                <Input
                                    id='event-start-time'
                                    type='time'
                                    value={startTime}
                                    onChange={(e) => setStartTime(e.target.value)}
                                    aria-invalid={Boolean(errors.startTime)}
                                />
                                <FieldError>{errors.startTime}</FieldError>
                            </Field>
                            <Field>
                                <FieldLabel htmlFor='event-end-time' data-invalid={Boolean(errors.endTime)}>
                                    {locale.endTime}
                                </FieldLabel>
                                <Input
                                    id='event-end-time'
                                    type='time'
                                    value={endTime}
                                    onChange={(e) => setEndTime(e.target.value)}
                                    aria-invalid={Boolean(errors.endTime)}
                                />
                                <FieldError>{errors.endTime}</FieldError>
                            </Field>
                        </div>
                    )}

                    <Field>
                        <FieldLabel htmlFor='event-group'>{locale.group}</FieldLabel>
                        <NativeSelect id='event-group' value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                            {groups.map((g) => (
                                <option key={g.id} value={g.id}>
                                    {g.name}
                                </option>
                            ))}
                        </NativeSelect>
                    </Field>

                    <Field>
                        <span className='text-xs leading-none font-medium text-foreground'>{locale.colorPicker}</span>
                        <ColorPicker value={color} onChange={setColor} label={locale.colorPicker} />
                    </Field>
                </div>
                <DialogFooter>
                    <Button variant='ghost' size='sm' onClick={() => onOpenChange(false)}>
                        {locale.cancel}
                    </Button>
                    <Button size='sm' onClick={handleSubmit}>
                        {locale.save}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
