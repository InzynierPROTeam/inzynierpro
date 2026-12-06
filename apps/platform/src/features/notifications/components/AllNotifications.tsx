import { notificationsInfiniteQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import { SuspenseInfiniteQuery } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { NotificationEntries } from './NotificationEntries'
import { NotificationsListEmpty } from './NotificationsList'

export const AllNotifications = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={notificationsInfiniteQueryOptions(apiHttpClient, user.id, { query: {} })}
      isDataEmpty={notifications => notifications.pages.every(page => page.data.length === 0)}
      noDataFallback={<NotificationsListEmpty />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          <NotificationEntries notifications={data.pages.flatMap(page => page.data)} />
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
  )
}
