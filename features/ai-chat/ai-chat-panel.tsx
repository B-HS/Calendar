'use client'

import { AiChat02Icon, Cancel01Icon, Refresh01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@sharpening/shadcn/components/button'
import { Empty } from '@sharpening/shadcn/components/empty'
import { Spinner } from '@sharpening/shadcn/components/spinner'
import { type FC, type PointerEvent, useEffect, useRef } from 'react'
import type { AiChatMessage as AiChatMessageType, AiModel, AiProvider } from '@/entities/ai/types'
import { AI_LABEL } from '@/shared/constant/ai'
import { cn } from '@/shared/lib/utils'
import { AiChatInput } from './ai-chat-input'
import { AiChatMessage } from './ai-chat-message'
import { AiChatModelSelect } from './ai-chat-model-select'
import { AiChatProviderSelect } from './ai-chat-provider-select'

type AiChatPanelProps = {
    width: number
    onResize: (width: number) => void
    providers: AiProvider[]
    selectedProvider: string
    onSelectProvider: (provider: string) => void
    models: AiModel[]
    selectedModelId: string
    onSelectModel: (modelId: string) => void
    canRefreshModels: boolean
    isRefreshingModels: boolean
    onRefreshModels: () => void
    messages: AiChatMessageType[]
    isStreaming: boolean
    onSend: (text: string) => void
    onCancel: () => void
    onClose: () => void
    layout?: 'inline' | 'sheet'
}

export const AiChatPanel: FC<AiChatPanelProps> = ({
    width,
    onResize,
    providers,
    selectedProvider,
    onSelectProvider,
    models,
    selectedModelId,
    onSelectModel,
    canRefreshModels,
    isRefreshingModels,
    onRefreshModels,
    messages,
    isStreaming,
    onSend,
    onCancel,
    onClose,
    layout = 'inline',
}) => {
    const draggingRef = useRef(false)
    const scrollRef = useRef<HTMLDivElement>(null)

    const isInline = layout === 'inline'
    const hasProviderSelect = providers.length > 1
    const hasModels = models.length > 0
    const hasModelBar = hasProviderSelect || hasModels || canRefreshModels

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        draggingRef.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (!draggingRef.current) return
        onResize(window.innerWidth - event.clientX)
    }

    const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
        draggingRef.current = false
        event.currentTarget.releasePointerCapture(event.pointerId)
    }

    useEffect(() => {
        const el = scrollRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [messages])

    return (
        <aside
            aria-label={AI_LABEL.title}
            className={cn('relative flex h-full min-h-0 flex-col bg-background', isInline ? 'shrink-0' : 'w-full')}
            style={isInline ? { width } : undefined}>
            {isInline && (
                <div
                    role='separator'
                    aria-label={AI_LABEL.resize}
                    aria-orientation='vertical'
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className='absolute inset-y-0 inset-s-0 z-10 w-px cursor-col-resize touch-none bg-border outline-none transition-colors after:absolute after:inset-y-0 after:-inset-x-1.5 hover:bg-ring'
                />
            )}
            <div className='flex h-sub-bar shrink-0 items-stretch justify-between border-b border-border'>
                <div className='flex min-w-0 items-center gap-2 ps-3'>
                    <HugeiconsIcon icon={AiChat02Icon} className='size-4 shrink-0' />
                    <h2 className='truncate text-xs leading-normal font-semibold'>{AI_LABEL.title}</h2>
                </div>
                <Button variant='ghost' size='bar-icon' aria-label={AI_LABEL.close} className='border-s border-border' onClick={onClose}>
                    <HugeiconsIcon icon={Cancel01Icon} />
                </Button>
            </div>
            {hasModelBar && (
                <div className='flex h-9 shrink-0 items-stretch border-b border-border'>
                    {hasProviderSelect && (
                        <AiChatProviderSelect
                            providers={providers}
                            selected={selectedProvider}
                            onSelect={onSelectProvider}
                            className='shrink-0 border-e border-border'
                        />
                    )}
                    {hasModels && (
                        <AiChatModelSelect models={models} selectedModelId={selectedModelId} onSelect={onSelectModel} className='min-w-0 flex-1' />
                    )}
                    {canRefreshModels && hasModels && (
                        <Button
                            variant='ghost'
                            size='bar-icon'
                            aria-label={AI_LABEL.refreshModels}
                            disabled={isRefreshingModels}
                            className='w-9 border-s border-border'
                            onClick={onRefreshModels}>
                            {isRefreshingModels ? <Spinner className='size-3.5' aria-hidden='true' /> : <HugeiconsIcon icon={Refresh01Icon} />}
                        </Button>
                    )}
                    {canRefreshModels && !hasModels && (
                        <Button
                            variant='ghost'
                            size='bar-sm'
                            disabled={isRefreshingModels}
                            className='flex-1 justify-start'
                            onClick={onRefreshModels}>
                            {AI_LABEL.refreshModels}
                        </Button>
                    )}
                </div>
            )}
            <div ref={scrollRef} className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3'>
                {messages.length === 0 ? (
                    <Empty icon={<HugeiconsIcon icon={AiChat02Icon} className='size-6' />} title={AI_LABEL.empty} className='flex-1 bg-background' />
                ) : (
                    messages.map((message, index) => <AiChatMessage key={index} message={message} />)
                )}
            </div>
            <AiChatInput isStreaming={isStreaming} onSend={onSend} onCancel={onCancel} />
        </aside>
    )
}
