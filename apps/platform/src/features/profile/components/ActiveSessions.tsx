import { loginSessionsInfiniteQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { ItemGroup } from '@inzpro/ui/components/item'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  DefaultErrorFallback,
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { Session, SessionSkeleton } from './Session'

export const ActiveSessions = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <ItemGroup render={<ul />}>
      <SuspenseQueryWrapper
        fallback={<ActiveSessionsSkeleton />}
        errorFallback={props => (
          <li>
            <DefaultErrorFallback {...props} />
          </li>
        )}
      >
        <SuspenseInfiniteQuery
          options={{
            ...loginSessionsInfiniteQueryOptions(apiHttpClient, user.id, { query: {} }),
            select: data => data.pages.flatMap(page => page.data),
          }}
          isDataEmpty={sessions => sessions.length === 0}
          noDataFallback={<NoActiveSessions />}
        >
          {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
            <>
              {data.map(session => (
                <Session
                  key={session.id}
                  session={session}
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
  )
}

const ActiveSessionsSkeleton = () => (
  <>
    <SessionSkeleton />
    <SessionSkeleton />
  </>
)

const NoActiveSessions = () => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Brak aktywnych sesji</EmptyTitle>
      </EmptyHeader>
    </Empty>
  </li>
)
