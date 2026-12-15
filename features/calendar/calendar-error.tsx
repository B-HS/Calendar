'use client'

import { Button } from '@sharpening/shadcn/components/button'
import type { FC } from 'react'

type CalendarErrorProps = {
    message: string
    retryLabel: string
    onRetry: () => void
}

export const CalendarError: FC<CalendarErrorProps> = ({ message, retryLabel, onRetry }) => (
    <div role='alert' className='flex min-h-dvh flex-col items-center justify-center gap-2.5 bg-background p-6 text-center'>
        <h1 className='text-sm font-semibold'>{message}</h1>
        <Button variant='outline' size='sm' onClick={onRetry}>
            {retryLabel}
        </Button>
    </div>
)
