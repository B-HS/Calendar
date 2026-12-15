'use client'

import type { FC } from 'react'
import { RadioGroupItem } from '@sharpening/shadcn/components/radio-group'
import { cn, resolveGroupColor } from '@/shared/lib/utils'

type SwatchRadioItemProps = {
    value: string
    colorClass: string
    label: string
    className?: string
}

export const SwatchRadioItem: FC<SwatchRadioItemProps> = ({ value, colorClass, label, className }) => (
    <RadioGroupItem
        value={value}
        aria-label={label}
        className={cn(
            'size-6 border-transparent bg-clip-content p-px data-[state=checked]:border-transparent data-[state=checked]:ring-1 data-[state=checked]:ring-foreground data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-popover [&>[data-slot=radio-group-indicator]]:hidden',
            resolveGroupColor(colorClass),
            className,
        )}
    />
)
