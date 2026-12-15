import type { FC } from 'react'
import { cn, resolveGroupColor } from '@/shared/lib/utils'

type GroupSwatchProps = {
    colorClass?: string
    className?: string
}

export const GroupSwatch: FC<GroupSwatchProps> = ({ colorClass, className }) => (
    <span aria-hidden='true' className={cn('block size-2.5 shrink-0 rounded-none', resolveGroupColor(colorClass), className)} />
)
