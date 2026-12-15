import type { FC } from 'react'
import { GROUP_COLOR_FALLBACK } from '@/shared/constant/color'
import { cn } from '@/shared/lib/utils'

type GroupSwatchProps = {
    colorClass?: string
    className?: string
}

export const GroupSwatch: FC<GroupSwatchProps> = ({ colorClass, className }) => (
    <span aria-hidden='true' className={cn('block size-2.5 shrink-0 rounded-none', colorClass ?? GROUP_COLOR_FALLBACK, className)} />
)
