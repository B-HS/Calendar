'use client'

import { SentIcon, StopIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@sharpening/shadcn/components/button'
import { Textarea } from '@sharpening/shadcn/components/textarea'
import { type FC, type FormEvent, type KeyboardEvent, useState } from 'react'
import { AI_LABEL } from '@/shared/constant/ai'

type AiChatInputProps = {
    isStreaming: boolean
    onSend: (text: string) => void
    onCancel: () => void
}

export const AiChatInput: FC<AiChatInputProps> = ({ isStreaming, onSend, onCancel }) => {
    const [value, setValue] = useState('')

    const submit = () => {
        const text = value.trim()
        if (!text || isStreaming) return
        onSend(text)
        setValue('')
    }

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        submit()
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== 'Enter' || event.shiftKey) return
        if (event.nativeEvent.isComposing) return
        event.preventDefault()
        submit()
    }

    return (
        <form onSubmit={handleSubmit} className='flex shrink-0 flex-col gap-2 border-t border-border bg-card p-3'>
            <Textarea
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder={AI_LABEL.placeholder}
                aria-label={AI_LABEL.placeholder}
                className='field-sizing-content max-h-32 min-h-16 w-full resize-none'
            />
            <div className='flex items-center justify-end'>
                {isStreaming ? (
                    <Button key='stop' type='button' variant='outline' onClick={onCancel}>
                        <HugeiconsIcon icon={StopIcon} />
                        {AI_LABEL.stop}
                    </Button>
                ) : (
                    <Button key='send' type='submit' variant='signal' disabled={!value.trim()}>
                        {AI_LABEL.send}
                        <HugeiconsIcon icon={SentIcon} />
                    </Button>
                )}
            </div>
        </form>
    )
}
