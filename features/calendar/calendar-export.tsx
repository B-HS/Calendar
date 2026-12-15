'use client'

import { Button } from '@sharpening/shadcn/components/button'
import { type FC, useState } from 'react'
import { CaldavProfileDialog } from '@/features/calendar/caldav-profile-dialog'
import { useCalendar } from '@/shared/hooks/use-calendar'
import { cn } from '@/shared/lib/utils'

type CalendarExportProps = {
    icsUrl?: string
    caldavUrl?: string
    caldavToken?: string
    subscriptionName?: string
    className?: string
}

export const CalendarExport: FC<CalendarExportProps> = ({ icsUrl, caldavUrl, caldavToken, subscriptionName, className }) => {
    const { locale } = useCalendar()
    const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false)

    return (
        <div className={cn('shrink-0 border-t border-sidebar-border', className)}>
            <div className='flex h-8 items-center ps-3'>
                <h2 className='text-2xs font-medium tracking-[0.025em] text-muted-foreground uppercase'>{locale.export}</h2>
            </div>
            <div className='flex flex-col gap-2 px-3 pb-3'>
                {caldavUrl && (
                    <Button variant='outline' size='sm' className='w-full' onClick={() => setIsProfileDialogOpen(true)}>
                        {locale.saveCaldavProfile}
                    </Button>
                )}

                {icsUrl && (
                    <Button variant='outline' size='sm' className='w-full' asChild>
                        <a href={icsUrl} download='calendar.ics'>
                            {locale.downloadIcsFile}
                        </a>
                    </Button>
                )}
            </div>

            {caldavUrl && caldavToken && (
                <CaldavProfileDialog
                    open={isProfileDialogOpen}
                    onOpenChange={setIsProfileDialogOpen}
                    caldavUrl={caldavUrl}
                    token={caldavToken}
                    defaultName={subscriptionName}
                />
            )}
        </div>
    )
}
