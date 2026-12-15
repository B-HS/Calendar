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
import type { AiProvider } from '@/entities/ai/types'
import { AI_LABEL } from '@/shared/constant/ai'
import { cn } from '@/shared/lib/utils'

type AiChatProviderSelectProps = {
    providers: AiProvider[]
    selected: string
    onSelect: (provider: string) => void
    className?: string
}

export const AiChatProviderSelect: FC<AiChatProviderSelectProps> = ({ providers, selected, onSelect, className }) => {
    const selectedLabel = providers.find((provider) => provider.provider === selected)?.displayName ?? selected

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant='ghost'
                    size='bar-sm'
                    aria-label={AI_LABEL.provider}
                    className={cn('max-w-40 min-w-0 justify-between gap-1', className)}>
                    <span className='truncate leading-normal'>{selectedLabel}</span>
                    <HugeiconsIcon icon={ArrowDown01Icon} className='size-3 text-muted-foreground' />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start' className='w-40'>
                <DropdownMenuRadioGroup value={selected} onValueChange={onSelect}>
                    {providers.map((item) => (
                        <DropdownMenuRadioItem key={item.provider} value={item.provider}>
                            <span className='truncate leading-normal'>{item.displayName}</span>
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
