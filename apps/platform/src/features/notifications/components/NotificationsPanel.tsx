import {
  badgeEarnedNotification,
  materialUpdateNotification,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import {
  notificationsInfiniteQueryOptions,
  unreadNotificationCountQueryOptions,
} from '@inzpro/queries/modules/notifications/queries'
import { Button } from '@inzpro/ui/components/button'
import { ItemGroup } from '@inzpro/ui/components/item'
import { useQuery } from '@tanstack/react-query'
import { Match } from 'effect'
import { CheckCheck } from 'lucide-react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useMarkAllNotificationsRead } from '../hooks/useMarkAllNotificationsRead'
import { BadgeNotificationItem } from './BadgeNotificationItem'
import { MaterialUpdateNotificationItem } from './MaterialUpdateNotificationItem'
import { ReportResolvedNotificationItem } from './ReportResolvedNotificationItem'

export const NotificationsPanel = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { data } = useQuery(unreadNotificationCountQueryOptions(apiHttpClient, user.id))
  const markAllRead = useMarkAllNotificationsRead(user.id)

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <Button
        variant="ghost"
        size="sm"
        className="self-end"
        disabled={markAllRead.isPending || (data?.unreadCount ?? 0) === 0}
        onClick={() => markAllRead.mutate()}
      >
        <CheckCheck />
        Oznacz wszystkie jako przeczytane
      </Button>
      <SuspenseQueryWrapper>
        <SuspenseInfiniteQuery
          options={notificationsInfiniteQueryOptions(apiHttpClient, user.id, { query: {} })}
          isDataEmpty={notifications => notifications.pages.every(page => page.data.length === 0)}
          noDataFallback={
            <p className="text-muted-foreground py-6 text-center">Nie masz jeszcze powiadomień.</p>
          }
        >
          {({
            data: notifications,
            fetchNextPage,
            hasNextPage,
            isFetchingNextPage,
            isFetchNextPageError,
          }) => (
            <div className="flex max-h-96 flex-col gap-3 overflow-y-auto">
              <ItemGroup
                render={<ul />}
                aria-label="Lista powiadomień"
                className="gap-2"
              >
                {notifications.pages
                  .flatMap(page => page.data)
                  .map(notification =>
                    Match.value(notification).pipe(
                      Match.discriminatorsExhaustive('kind')({
                        [badgeEarnedNotification]: badge => (
                          <BadgeNotificationItem
                            key={badge.id}
                            notification={badge}
                          />
                        ),
                        [materialUpdateNotification]: materialUpdate => (
                          <MaterialUpdateNotificationItem
                            key={materialUpdate.id}
                            notification={materialUpdate}
                          />
                        ),
                        [reportResolvedNotification]: reportResolved => (
                          <ReportResolvedNotificationItem
                            key={reportResolved.id}
                            notification={reportResolved}
                          />
                        ),
                      }),
                    ),
                  )}
              </ItemGroup>
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </div>
          )}
        </SuspenseInfiniteQuery>
      </SuspenseQueryWrapper>
    </div>
  )
}
