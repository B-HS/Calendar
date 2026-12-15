'use client'

import { AiChat02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Toggle } from '@sharpening/shadcn/components/toggle'
import type { FC } from 'react'
import { AI_LABEL } from '@/shared/constant/ai'

type AiChatToggleProps = {
    isOpen: boolean
    onToggle: () => void
}

export const AiChatToggle: FC<AiChatToggleProps> = ({ isOpen, onToggle }) => (
    <Toggle
        size='bar'
        pressed={isOpen}
        onPressedChange={() => onToggle()}
        aria-label={AI_LABEL.title}
        className='w-10 border-s border-border px-0 text-foreground'>
        <HugeiconsIcon icon={AiChat02Icon} aria-hidden='true' />
    </Toggle>
)
