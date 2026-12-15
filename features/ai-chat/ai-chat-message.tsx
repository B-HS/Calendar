'use client'

import { Bubble } from '@sharpening/shadcn/components/bubble'
import { Markdown } from '@sharpening/shadcn/components/markdown'
import { Spinner } from '@sharpening/shadcn/components/spinner'
import type { FC } from 'react'
import type { AiChatMessage as AiChatMessageType } from '@/entities/ai/types'
import { AI_LABEL, AI_MARKDOWN_CLASS, AI_MARKDOWN_IMAGE_PATTERN } from '@/shared/constant/ai'

type AiChatMessageProps = {
    message: AiChatMessageType
}

const BUBBLE_CLASS = 'w-fit max-w-[85%] wrap-anywhere'

const stripMarkdownImages = (content: string): string => {
    const stripped = content.replace(AI_MARKDOWN_IMAGE_PATTERN, '$1')
    return stripped === content ? content : stripMarkdownImages(stripped)
}

export const AiChatMessage: FC<AiChatMessageProps> = ({ message }) => {
    if (message.role === 'user') {
        return (
            <Bubble roleVariant='user' className={`ms-auto whitespace-pre-wrap ${BUBBLE_CLASS}`}>
                {message.content}
            </Bubble>
        )
    }

    if (message.content === '') {
        return (
            <Bubble roleVariant='assistant' className='flex w-fit items-center gap-2 text-muted-foreground'>
                <Spinner className='size-3.5' aria-hidden='true' />
                {AI_LABEL.thinking}…
            </Bubble>
        )
    }

    return (
        <Bubble roleVariant='assistant' className={BUBBLE_CLASS}>
            <Markdown content={stripMarkdownImages(message.content)} className={AI_MARKDOWN_CLASS} />
        </Bubble>
    )
}
