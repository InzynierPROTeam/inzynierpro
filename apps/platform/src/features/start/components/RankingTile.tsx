import type { Ranking } from '@inzpro/api-contracts/modules/rankings/responses'
import type { RankingPosition } from '@inzpro/domain/modules/rankings/ranking'
import { examSessionRankingQueryOptions } from '@inzpro/queries/modules/rankings/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { Empty, EmptyDescription, EmptyTitle } from '@inzpro/ui/components/empty'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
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
    background="gradient-brand-blue-light"
    to="/ranking"
    className="@2xl:flex-1"
  >
    <CardContent className="flex flex-col gap-1">
      <SuspenseQueryWrapper
        fallback={<RankingSkeleton />}
        errorFallback={({ reset }) => <RankingError reset={reset} />}
      >
        <RankingSummary />
      </SuspenseQueryWrapper>
    </CardContent>
  </StartLinkTile>
)

const selectPosition = ({ viewer }: Ranking) => viewer?.position ?? null

const RankingSummary = () => {
  const {
    session: { user },
    selectedPath: { goal },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{
        ...examSessionRankingQueryOptions(apiHttpClient, user.id, {
          params: { examSessionId: goal.examSessionId },
        }),
        select: selectPosition,
      }}
      isDataEmpty={(position): position is null => position === null}
      noDataFallback={<RankingNotRanked />}
    >
      {position => <RankedPosition position={position} />}
    </SuspenseQuery>
  )
}

type RankedPositionProps = { position: RankingPosition }

const RankedPosition: React.FC<RankedPositionProps> = ({ position }) => (
  <>
    <p className="text-lg font-semibold">Twoje miejsce: {position}</p>
    <CardDescription className="text-xs text-current/80">W rankingu Twojej sesji</CardDescription>
  </>
)

const RankingNotRanked = () => (
  <Empty className="items-start gap-1 text-left">
    <EmptyTitle className="font-semibold tracking-normal">Poza rankingiem</EmptyTitle>
    <EmptyDescription className="text-xs text-current/80">
      Zbierz pierwsze cegiełki, aby się pojawić
    </EmptyDescription>
  </Empty>
)

type RankingErrorProps = { reset: () => void }

const RankingError = ({ reset }: RankingErrorProps) => (
  <Empty
    role="alert"
    className="items-start gap-1 text-left"
  >
    <EmptyTitle className="font-semibold tracking-normal">
      Nie udało się wczytać rankingu
    </EmptyTitle>
    <Button
      variant="link"
      size="empty"
      className="relative z-10 rounded-sm text-xs text-current"
      onClick={reset}
    >
      Spróbuj ponownie
    </Button>
  </Empty>
)

const RankingSkeleton = () => (
  <>
    <TextSkeleton
      size="lg"
      variant="primary-foreground"
      className="w-32"
    />
    <TextSkeleton
      size="xs"
      variant="primary-foreground"
      className="w-36"
    />
  </>
)
