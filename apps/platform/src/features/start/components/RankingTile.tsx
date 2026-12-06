import { examSessionRankingQueryOptions } from '@inzpro/queries/modules/rankings/queries'
import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Trophy } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { StartLinkTile } from './StartLinkTile'

export const RankingTile = () => (
  <StartLinkTile
    title="Ranking"
    icon={<Trophy />}
    background="gradient-brand"
    to="/ranking"
    className="@3xl:flex-1"
  >
    <CardContent className="flex flex-col gap-1">
      <RankingSummary />
    </CardContent>
  </StartLinkTile>
)

const RankingSummary = () => {
  const {
    session: { user },
    selectedPath: { goal },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<RankingSkeleton />}
      errorFallback={() => <RankingError />}
    >
      <SuspenseQuery
        options={examSessionRankingQueryOptions(apiHttpClient, user.id, {
          params: { examSessionId: goal.examSessionId },
        })}
        isDataEmpty={() => false}
      >
        {({ viewer }) =>
          viewer === null ? <RankingNotRanked /> : <RankingPosition position={viewer.position} />
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type RankingPositionProps = { position: number }

const RankingPosition: React.FC<RankingPositionProps> = ({ position }) => (
  <>
    <p className="text-lg font-semibold">Twoje miejsce: {position}</p>
    <CardDescription className="text-xs text-current/70">W rankingu Twojej sesji</CardDescription>
  </>
)

const RankingNotRanked = () => (
  <>
    <p className="text-lg font-semibold">Poza rankingiem</p>
    <CardDescription className="text-xs text-current/70">
      Zbierz pierwsze cegiełki, aby się pojawić
    </CardDescription>
  </>
)

const RankingError = () => <p className="text-lg font-semibold">Błąd wczytywania</p>

const RankingSkeleton = () => (
  <div className="flex flex-col gap-2">
    <Skeleton
      variant="primary-foreground"
      className="h-6 w-32"
    />
    <Skeleton
      variant="primary-foreground"
      className="h-4 w-24"
    />
  </div>
)
