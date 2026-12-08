import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import type React from 'react'
import { cn } from 'tailwind-variants'
import { StreakIcon } from '~platform/components/StreakIcon'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { StreakShareButton } from '~platform/features/sharePoster/components/StreakShareButton'
import { BridgesHelp } from '~platform/features/streak/components/BridgesHelp'
import { formatDays } from '~platform/features/streak/utils'
import { apiHttpClient } from '~platform/lib/api-client'

type StreakTileProps = { className?: string }

export const StreakTile: React.FC<StreakTileProps> = ({ className }) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <Card
      role="region"
      aria-label="Seria nauki"
      className={cn('@container', className)}
    >
      <CardHeader className="flex items-center gap-3">
        <IconWrapper variant="primary-soft">
          <StreakIcon />
        </IconWrapper>
        <div className="flex flex-col">
          <CardTitle className="font-semibold">
            <h2>Seria nauki</h2>
          </CardTitle>
          <CardDescription>Dni nauki z rzędu</CardDescription>
        </div>
      </CardHeader>
      <SuspenseQueryWrapper
        fallback={<StreakTileContentSkeleton />}
        errorFallback={({ reset }) => <StreakTileContentError reset={reset} />}
      >
        <SuspenseQuery
          options={streakQueryOptions(apiHttpClient, user.id)}
          isDataEmpty={() => false}
        >
          {streak => (
            <>
              <CardContent className="flex flex-1 flex-col justify-center gap-6">
                <p className="text-4xl font-semibold @max-lg:text-3xl">
                  {formatDays(streak.currentStreak)}
                </p>
                <dl className="flex flex-col gap-1 text-sm">
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground">Najdłuższa seria:</dt>
                    <dd className="font-medium">{formatDays(streak.longestStreak)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground">Mosty:</dt>
                    <dd className="-mt-0.5 flex items-center gap-1 font-medium">
                      {streak.bridgeCount} z {streak.bridgeLimit}
                      <BridgesHelp bridgeLimit={streak.bridgeLimit} />
                    </dd>
                  </div>
                </dl>
              </CardContent>
              <CardFooter className="mt-auto">
                <StreakShareButton streak={streak.currentStreak} />
              </CardFooter>
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </Card>
  )
}

const StreakTileContentSkeleton = () => (
  <CardContent>
    <Skeleton className="h-24 w-48" />
  </CardContent>
)

type StreakTileContentErrorProps = { reset: () => void }

const StreakTileContentError: React.FC<StreakTileContentErrorProps> = ({ reset }) => (
  <CardContent
    role="alert"
    className="flex flex-1 flex-col items-start justify-center gap-3"
  >
    <p className="text-muted-foreground text-sm">Nie udało się wczytać serii nauki.</p>
    <Button
      variant="outline"
      size="sm"
      onClick={reset}
    >
      Spróbuj ponownie
    </Button>
  </CardContent>
)
