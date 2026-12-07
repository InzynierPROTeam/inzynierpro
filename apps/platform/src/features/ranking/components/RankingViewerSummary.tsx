import type { RankingEntry } from '@inzpro/api-contracts/modules/rankings/responses'
import {
  examSessionRankingQueryOptions,
  periodRankingQueryOptions,
} from '@inzpro/queries/modules/rankings/queries'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Trophy } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { BricksAmount } from '~platform/features/learningXp/components/BricksAmount'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { rankingPeriodOf, rankingRouteApi } from '../utils'
import { defaultRankingPeriodOption, examSessionOption } from '../validation'

export const RankingViewerSummary = () => (
  <SuspenseQueryWrapper
    fallback={<RankingViewerSummarySkeleton />}
    errorFallback={() => null}
  >
    <RankingViewerSummaryContent />
  </SuspenseQueryWrapper>
)

const RankingViewerSummaryContent = () => {
  const {
    session: { user },
    selectedPath: { goal },
  } = onboardedRouteApi.useRouteContext()

  const { okres = defaultRankingPeriodOption } = rankingRouteApi.useSearch()

  return okres === examSessionOption ? (
    <SuspenseQuery
      options={examSessionRankingQueryOptions(apiHttpClient, user.id, {
        params: { examSessionId: goal.examSessionId },
      })}
      isDataEmpty={ranking => ranking.entries.length === 0}
      noDataFallback={null}
    >
      {ranking => <ViewerSummary viewer={ranking.viewer} />}
    </SuspenseQuery>
  ) : (
    <SuspenseQuery
      options={periodRankingQueryOptions(apiHttpClient, user.id, {
        params: { period: rankingPeriodOf[okres] },
      })}
      isDataEmpty={ranking => ranking.entries.length === 0}
      noDataFallback={null}
    >
      {ranking => <ViewerSummary viewer={ranking.viewer} />}
    </SuspenseQuery>
  )
}

type ViewerSummaryProps = { viewer: RankingEntry | null }

export const ViewerSummary: React.FC<ViewerSummaryProps> = ({ viewer }) =>
  viewer === null ? <ViewerWithoutBricks /> : <ViewerPlacement viewer={viewer} />

type ViewerSummaryCardProps = { children: React.ReactNode }

const ViewerSummaryCard: React.FC<ViewerSummaryCardProps> = ({ children }) => (
  <Item
    render={<section />}
    aria-label="Twój wynik"
    variant="background"
  >
    <ItemMedia>
      <IconWrapper
        variant="background"
        size="sm"
      >
        <Trophy />
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-1">{children}</ItemContent>
  </Item>
)

type ViewerPlacementProps = { viewer: RankingEntry }

const ViewerPlacement: React.FC<ViewerPlacementProps> = ({ viewer }) => (
  <ViewerSummaryCard>
    <ItemTitle>Twoje miejsce: {viewer.position}.</ItemTitle>
    <ItemDescription>
      <BricksAmount amount={viewer.xp} />
    </ItemDescription>
  </ViewerSummaryCard>
)

const ViewerWithoutBricks = () => (
  <ViewerSummaryCard>
    <ItemTitle>Nie masz jeszcze cegiełek w tym okresie</ItemTitle>
    <ItemDescription>Zbieraj cegiełki za naukę, aby pojawić się w rankingu.</ItemDescription>
  </ViewerSummaryCard>
)

const RankingViewerSummarySkeleton = () => (
  <Item
    aria-hidden
    variant="background"
  >
    <ItemMedia>
      <IconWrapper
        variant="background"
        size="sm"
      >
        <Trophy className="animate-pulse" />
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-1">
      <TextSkeleton
        size="sm"
        leading="snug"
        className="w-36"
      />
      <TextSkeleton
        size="sm"
        className="w-16"
      />
    </ItemContent>
  </Item>
)
