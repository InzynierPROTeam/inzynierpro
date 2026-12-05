import type { Streak } from '@inzpro/api-contracts/modules/streak/responses'
import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@inzpro/ui/components/popover'
import { useQuery } from '@tanstack/react-query'
import { Flame } from 'lucide-react'
import { cx } from 'tailwind-variants'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { StreakShareButton } from '~platform/features/sharePoster/components/StreakShareButton'
import { apiHttpClient } from '~platform/lib/api-client'

import { formatDays } from '../utils'
import { BridgesHelp } from './BridgesHelp'

export const StreakButton = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { data: streak } = useQuery(streakQueryOptions(apiHttpClient, user.id))

  if (streak === undefined) {
    return null
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            className="max-lg:h-8 max-lg:gap-1 max-lg:px-2.5"
            aria-label={`Seria dni nauki: ${formatDays(streak.currentStreak)}`}
          />
        }
      >
        <Flame
          className={cx(
            'size-5 max-lg:size-4',
            streak.todayQualifies && 'fill-orange-500 text-orange-500',
            !streak.todayQualifies && streak.pendingBridgeCount > 0 && 'text-orange-500/60',
            !streak.todayQualifies && streak.pendingBridgeCount === 0 && 'text-muted-foreground',
          )}
        />
        {streak.currentStreak}
      </PopoverTrigger>
      <PopoverContent align="end">
        <PopoverTitle>Seria dni nauki</PopoverTitle>
        <PopoverDescription>
          <TodayProgress streak={streak} />
        </PopoverDescription>
        <dl className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Obecna seria</dt>
            <dd className="font-medium">{formatDays(streak.currentStreak)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Najdłuższa seria</dt>
            <dd className="font-medium">{formatDays(streak.longestStreak)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground flex items-center gap-1">
              Mosty
              <BridgesHelp bridgeLimit={streak.bridgeLimit} />
            </dt>
            <dd className="font-medium">
              {streak.bridgeCount} z {streak.bridgeLimit}
            </dd>
          </div>
        </dl>
        <StreakShareButton streak={streak.currentStreak} />
      </PopoverContent>
    </Popover>
  )
}

type TodayProgressProps = {
  streak: Streak
}

const formatMissedDays = (days: number) =>
  days === 1 ? 'Wczoraj nie było nauki.' : `Ostatnie ${days} dni bez nauki.`

const formatBridges = (bridges: number) => `${bridges} ${bridges === 1 ? 'mostowi' : 'mostom'}`

const TodayProgress = ({ streak }: TodayProgressProps) => {
  if (streak.todayQualifies) {
    return 'Dzisiejszy dzień już się liczy do serii.'
  }

  const progress = `Dzisiaj: ${streak.todayAnswerCount} z ${streak.dailyAnswerThreshold} wymaganych odpowiedzi`

  if (streak.pendingBridgeCount === 0) {
    return progress
  }

  return `${formatMissedDays(streak.pendingBridgeCount)} Zalicz dzisiejszy dzień, a seria przetrwa dzięki ${formatBridges(streak.pendingBridgeCount)}. ${progress}`
}
