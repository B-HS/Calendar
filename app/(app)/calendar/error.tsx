'use client'

import type { FC } from 'react'
import { CalendarError } from '@/features/calendar/calendar-error'
import { ko } from '@/shared/lib/i18n'

type CalendarErrorPageProps = {
    retry: () => void
}

const CalendarErrorPage: FC<CalendarErrorPageProps> = ({ retry }) => (
    <CalendarError message={ko.dataLoadError} retryLabel={ko.retry} onRetry={retry} />
)

export default CalendarErrorPage
