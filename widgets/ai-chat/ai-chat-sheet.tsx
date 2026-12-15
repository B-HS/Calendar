'use client'

import { Sheet, SheetContent, SheetTitle } from '@sharpening/shadcn/components/sheet'
import type { FC } from 'react'
import { AiChatWidget } from '@/widgets/ai-chat/ai-chat-widget'
import { AI_LABEL } from '@/shared/constant/ai'

type AiChatSheetProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    today: string
}

export const AiChatSheet: FC<AiChatSheetProps> = ({ open, onOpenChange, today }) => (
    <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side='right' hasCloseButton={false} aria-describedby={undefined} className='w-full max-w-full p-0 sm:max-w-md'>
            <SheetTitle className='sr-only'>{AI_LABEL.title}</SheetTitle>
            <AiChatWidget today={today} layout='sheet' onClose={() => onOpenChange(false)} />
        </SheetContent>
    </Sheet>
)
