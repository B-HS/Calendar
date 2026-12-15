'use client'

import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@sharpening/shadcn/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@sharpening/shadcn/components/dropdown-menu'
import type { FC } from 'react'
import type { AiModel } from '@/entities/ai/types'
import { AI_LABEL } from '@/shared/constant/ai'
import { cn } from '@/shared/lib/utils'

type AiChatModelSelectProps = {
    models: AiModel[]
    selectedModelId: string
    onSelect: (modelId: string) => void
    className?: string
}

export const AiChatModelSelect: FC<AiChatModelSelectProps> = ({ models, selectedModelId, onSelect, className }) => {
    const selectedLabel = models.find((model) => model.modelId === selectedModelId)?.displayName ?? selectedModelId

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant='ghost' size='bar-sm' aria-label={AI_LABEL.model} className={cn('min-w-0 justify-between gap-1', className)}>
                    <span className='truncate leading-normal'>{selectedLabel}</span>
                    <HugeiconsIcon icon={ArrowDown01Icon} className='size-3 text-muted-foreground' />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start' className='max-h-(--radix-dropdown-menu-content-available-height) w-56 overflow-y-auto'>
                <DropdownMenuRadioGroup value={selectedModelId} onValueChange={onSelect}>
                    {models.map((model) => (
                        <DropdownMenuRadioItem key={model.modelId} value={model.modelId}>
                            <span className='truncate leading-normal'>{model.displayName}</span>
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
