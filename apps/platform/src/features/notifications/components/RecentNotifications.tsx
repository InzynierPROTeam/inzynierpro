import { unreadNotificationPriority } from '@inzpro/domain/modules/notifications/notification'
import { notificationsQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { SuspenseQuery } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { notificationPanelLimit } from '../config/panel'
import { NotificationEntries } from './NotificationEntries'
import { NotificationsListEmpty } from './NotificationsList'

export const RecentNotifications = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={notificationsQueryOptions(apiHttpClient, user.id, {
        query: { priority: unreadNotificationPriority, limit: notificationPanelLimit },
      })}
      isDataEmpty={({ data }) => data.length === 0}
      noDataFallback={<NotificationsListEmpty />}
    >
      {({ data }) => <NotificationEntries notifications={data} />}
    </SuspenseQuery>
  )
}
