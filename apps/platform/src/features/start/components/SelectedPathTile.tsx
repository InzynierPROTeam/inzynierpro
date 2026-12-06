import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { Badge } from '@inzpro/ui/components/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { getExamAccessLabel } from '@inzpro/utils/exam-access'
import { StreakIcon } from '~platform/components/StreakIcon'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import {
  StreakShareButton,
  StreakShareButtonSkeleton,
} from '~platform/features/sharePoster/components/StreakShareButton'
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
      <CardContent className="flex items-center gap-2">
        <span className="text-muted-foreground text-base font-semibold">Dni z rzędu:</span>
        <SuspenseQueryWrapper
          fallback={<StreakSummarySkeleton />}
          errorFallback={() => (
            <span className="text-destructive text-sm font-medium">Błąd wczytywania</span>
          )}
        >
          <SuspenseQuery
            options={streakQueryOptions(apiHttpClient, user.id)}
            isDataEmpty={() => false}
          >
            {streak => (
              <>
                <span className="text-3xl font-bold tabular-nums">{streak.currentStreak}</span>
                <StreakIcon
                  streak={streak}
                  className="size-6"
                />
                <StreakShareButton
                  streak={streak.currentStreak}
                  className="ml-auto"
                />
              </>
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </CardContent>
      <StreakWarning />
    </Card>
  )
}

const StreakSummarySkeleton = () => (
  <>
    <TextSkeleton
      size="3xl"
      className="w-8"
    />
    <StreakIcon className="text-muted size-6 animate-pulse" />
    <StreakShareButtonSkeleton className="ml-auto" />
  </>
)
