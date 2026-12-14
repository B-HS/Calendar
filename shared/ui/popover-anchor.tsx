'use client'

import { Popover as RadixPopover } from 'radix-ui'
import type { ComponentProps, FC } from 'react'

export const PopoverAnchor: FC<ComponentProps<typeof RadixPopover.Anchor>> = (props) => <RadixPopover.Anchor data-slot='popover-anchor' {...props} />
