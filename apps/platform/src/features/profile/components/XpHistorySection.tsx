import { xpHistoryInfiniteQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BrickWall } from 'lucide-react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  DefaultErrorFallback,
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import {
  XpHistoryItem,
  XpHistoryItemSkeleton,
} from '~platform/features/learningXp/components/XpHistoryItem'
import { xpHistorySectionId } from '~platform/features/learningXp/utils/bricks'
import { apiHttpClient } from '~platform/lib/api-client'

export const XpHistorySection = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <section
      id={xpHistorySectionId}
      aria-labelledby="xp-history-title"
      className="app-layout-section gap-6"
    >
      <SectionHeader size="sm">
        <SectionHeaderContent>
          <SectionHeaderTitle
            id="xp-history-title"
            render={<h2 />}
          >
            Historia cegiełek
          </SectionHeaderTitle>
          <SectionHeaderDescription>
            Cegiełki zebrane każdego dnia, od najnowszych.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <ItemGroup render={<ul />}>
        <SuspenseQueryWrapper
          fallback={<XpHistorySkeleton />}
          errorFallback={props => (
            <li>
              <DefaultErrorFallback {...props} />
            </li>
          )}
        >
          <SuspenseInfiniteQuery
            options={xpHistoryInfiniteQueryOptions(apiHttpClient, user.id, { query: {} })}
            isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
            noDataFallback={<NoBricks />}
          >
            {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
              <>
                {data.pages
                  .flatMap(page => page.data)
                  .map((entry, index) => (
                    <XpHistoryItem
                      key={index}
                      entry={entry}
                    />
                  ))}
                {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
                  <li className="flex flex-col">
                    <InfiniteQueryFooter
                      hasNextPage={hasNextPage}
                      isFetchingNextPage={isFetchingNextPage}
                      isFetchNextPageError={isFetchNextPageError}
                      fetchNextPage={fetchNextPage}
                    />
                  </li>
                )}
              </>
            )}
          </SuspenseInfiniteQuery>
        </SuspenseQueryWrapper>
      </ItemGroup>
    </section>
  )
}

const XpHistorySkeleton = () => (
  <>
    <XpHistoryItemSkeleton />
    <XpHistoryItemSkeleton />
    <XpHistoryItemSkeleton />
  </>
)

const NoBricks = () => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <BrickWall />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie masz jeszcze cegiełek</EmptyTitle>
        <EmptyDescription>
          Cegiełki zbierasz za odpowiedzi w nauce, mini-quizy i egzaminy próbne.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)
