'use client'

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/shadcn/components/alert-dialog'
import type { FC } from 'react'
import { useCalendar } from '@/shared/hooks/use-calendar'

type CalendarDeleteDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: () => void
}

export const CalendarDeleteDialog: FC<CalendarDeleteDialogProps> = ({ open, onOpenChange, onConfirm }) => {
    const { locale } = useCalendar()

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className='max-w-sm'>
                <AlertDialogHeader>
                    <AlertDialogTitle>{locale.deleteConfirmTitle}</AlertDialogTitle>
                    <AlertDialogDescription>{locale.deleteConfirmDescription}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{locale.cancel}</AlertDialogCancel>
                    <AlertDialogAction onClick={onConfirm}>{locale.delete}</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
