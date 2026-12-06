import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { Badge } from '@inzpro/ui/components/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { getExamAccessLabel } from '@inzpro/utils/exam-access'
import { StreakIcon } from '~platform/components/StreakIcon'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { StreakShareButton } from '~platform/features/sharePoster/components/StreakShareButton'
import { StreakWarning } from '~platform/features/streak/components/StreakWarning'
import { apiHttpClient } from '~platform/lib/api-client'

export const SelectedPathTile = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <Card className="col-span-6 justify-between @max-3xl:col-span-full">
      <CardHeader className="flex flex-col items-start gap-2">
        <Badge
          variant="outline-primary"
          size="xs"
        >
          {getExamAccessLabel(selectedPath.accessScope)}
        </Badge>
        <div className="flex flex-col gap-1">
          <CardTitle className="text-lg font-semibold">
            <h2>{selectedPath.specialization.name}</h2>
          </CardTitle>
          <CardDescription>
            {selectedPath.qualificationKind.name} • {selectedPath.qualificationScope.name}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <SuspenseQueryWrapper
          fallback={<Skeleton className="h-9 w-48" />}
          errorFallback={() => null}
        >
          <SuspenseQuery
            options={streakQueryOptions(apiHttpClient, user.id)}
            isDataEmpty={() => false}
          >
            {streak => (
              <div className="flex items-center justify-between gap-4">
                <p className="flex items-center gap-2 text-3xl font-bold tabular-nums">
                  <span className="text-muted-foreground text-base font-semibold">
                    Dni z rzędu:
                  </span>
                  {streak.currentStreak}
                  <StreakIcon
                    streak={streak}
                    className="size-6"
                  />
                </p>
                <StreakShareButton streak={streak.currentStreak} />
              </div>
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </CardContent>
      <StreakWarning />
    </Card>
  )
}
