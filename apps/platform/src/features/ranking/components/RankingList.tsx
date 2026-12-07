import type { Ranking } from '@inzpro/api-contracts/modules/rankings/responses'
import {
  examSessionRankingQueryOptions,
  periodRankingQueryOptions,
} from '@inzpro/queries/modules/rankings/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { CircleAlert, EllipsisVertical, Trophy } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { rankingPeriodOf, rankingRouteApi } from '../utils'
import { defaultRankingPeriodOption, examSessionOption } from '../validation'
import { RankingEntryItem, RankingEntryItemSkeleton } from './RankingEntryItem'

export const RankingList = () => (
  <ItemGroup
    render={<ol />}
    aria-label="Ranking"
  >
    <SuspenseQueryWrapper
      fallback={<RankingListSkeleton />}
      errorFallback={({ reset }) => <RankingListError reset={reset} />}
    >
      <RankingListContent />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const RankingListContent = () => {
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
      noDataFallback={<RankingListEmpty />}
    >
      {ranking => <RankingListEntries ranking={ranking} />}
    </SuspenseQuery>
  ) : (
    <SuspenseQuery
      options={periodRankingQueryOptions(apiHttpClient, user.id, {
        params: { period: rankingPeriodOf[okres] },
      })}
      isDataEmpty={ranking => ranking.entries.length === 0}
      noDataFallback={<RankingListEmpty />}
    >
      {ranking => <RankingListEntries ranking={ranking} />}
    </SuspenseQuery>
  )
}

type RankingListEntriesProps = { ranking: Ranking }

export const RankingListEntries: React.FC<RankingListEntriesProps> = ({
  ranking: { entries, viewer },
}) => {
  const ownEntryOutsideTop =
    viewer !== null && !entries.some(entry => entry.userId === viewer.userId) ? viewer : null

  return (
    <>
      {entries.map(entry => (
        <RankingEntryItem
          key={entry.userId}
          entry={entry}
          own={entry.userId === viewer?.userId}
        />
      ))}
      {ownEntryOutsideTop !== null && (
        <>
          <li
            aria-hidden
            className="flex justify-center"
          >
            <EllipsisVertical className="text-muted-foreground size-5" />
          </li>
          <RankingEntryItem
            entry={ownEntryOutsideTop}
            own
          />
        </>
      )}
    </>
  )
}

const RankingListSkeleton = () => (
  <>
    <RankingEntryItemSkeleton />
    <RankingEntryItemSkeleton />
    <RankingEntryItemSkeleton />
    <RankingEntryItemSkeleton />
    <RankingEntryItemSkeleton />
  </>
)

const RankingListEmpty = () => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Trophy />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Ranking jest jeszcze pusty</EmptyTitle>
        <EmptyDescription>Nikt nie zebrał jeszcze cegiełek w tym okresie.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)

type RankingListErrorProps = { reset: () => void }

const RankingListError: React.FC<RankingListErrorProps> = ({ reset }) => (
  <li>
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać rankingu</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
