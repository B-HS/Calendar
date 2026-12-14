'use client'

import type { FC } from 'react'
import { RadioGroup } from '@sharpening/shadcn/components/radio-group'
import { EVENT_COLOR_LABEL, EVENT_COLORS, isEventColor, type EventColor } from '@/shared/constant/color'
import { SwatchRadioItem } from '@/shared/ui/swatch-radio-item'

type ColorPickerProps = {
    value?: string
    onChange: (color: EventColor) => void
    label?: string
}

export const ColorPicker: FC<ColorPickerProps> = ({ value, onChange, label }) => (
    <RadioGroup
        value={value ?? ''}
        onValueChange={(next) => isEventColor(next) && onChange(next)}
        aria-label={label}
        className='flex flex-wrap gap-1.5'>
        {EVENT_COLORS.map((color) => (
            <SwatchRadioItem key={color} value={color} colorClass={color} label={EVENT_COLOR_LABEL[color]} />
        ))}
    </RadioGroup>
)
