import { BrickWall } from 'lucide-react'
import type React from 'react'
import { cn } from 'tailwind-variants'

import { bricksNounOf } from '../utils/bricks'

type BricksAmountProps = {
  amount: number
  className?: string
}

export const BricksAmount: React.FC<BricksAmountProps> = ({ amount, className }) => (
  <span className={cn('inline-flex items-center gap-1 tabular-nums', className)}>
    {amount}
    <BrickWall
      aria-hidden
      className="size-[1.1em] shrink-0"
    />
    <span className="sr-only"> {bricksNounOf(amount)}</span>
  </span>
)
