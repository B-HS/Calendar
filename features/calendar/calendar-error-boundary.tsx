'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ko } from '@/shared/lib/i18n'
import type { CalendarLocale } from '@/entities/calendar/types'
import { CalendarError } from './calendar-error'

type Props = { children: ReactNode; fallbackMessage?: string; locale?: CalendarLocale }
type State = { hasError: boolean }

export class CalendarErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false }

    static getDerivedStateFromError(): State {
        return { hasError: true }
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('[CalendarErrorBoundary]', error, info)
    }

    render() {
        if (this.state.hasError) {
            const locale = this.props.locale ?? ko
            return (
                <CalendarError
                    message={this.props.fallbackMessage ?? locale.errorOccurred}
                    retryLabel={locale.retry}
                    onRetry={() => this.setState({ hasError: false })}
                />
            )
        }
        return this.props.children
    }
}
