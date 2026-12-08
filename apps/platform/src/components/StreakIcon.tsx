import type { Streak } from '@inzpro/api-contracts/modules/streak/responses'
import { Flame } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'

type StreakIconProps = {
  streak?: Pick<Streak, 'todayQualifies' | 'pendingBridgeCount'>
  className?: string
}

export const StreakIcon: React.FC<StreakIconProps> = ({ streak, className }) => (
  <Flame
    aria-hidden
    className={cx(
      streak?.todayQualifies && 'fill-streak text-streak',
      streak !== undefined &&
        !streak.todayQualifies &&
        streak.pendingBridgeCount > 0 &&
        'text-streak/60',
      streak !== undefined &&
        !streak.todayQualifies &&
        streak.pendingBridgeCount === 0 &&
        'text-muted-foreground',
      className,
    )}
  />
)
