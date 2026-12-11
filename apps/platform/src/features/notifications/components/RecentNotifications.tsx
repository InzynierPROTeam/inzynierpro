import type { Notification } from '@inzpro/api-contracts/modules/notifications/responses'
import { unreadNotificationPriority } from '@inzpro/domain/modules/notifications/notification'
import { notificationsQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { useLayoutEffect } from 'react'
import { SuspenseQuery } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { notificationPanelLimit } from '../config/panel'
import { NotificationEntries } from './NotificationEntries'
import { NotificationsListEmpty } from './NotificationsList'

type RecentNotificationsProps = {
  onDisplayed?: (notifications: ReadonlyArray<Notification>) => void
}

export const RecentNotifications = ({ onDisplayed }: RecentNotificationsProps) => {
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
      {({ data }) => (
        <RecentNotificationEntries
          notifications={data}
          onDisplayed={onDisplayed}
        />
      )}
    </SuspenseQuery>
  )
}

type RecentNotificationEntriesProps = {
  notifications: ReadonlyArray<Notification>
  onDisplayed: RecentNotificationsProps['onDisplayed']
}

const RecentNotificationEntries = ({
  notifications,
  onDisplayed,
}: RecentNotificationEntriesProps) => {
  useLayoutEffect(() => {
    onDisplayed?.(notifications)
  }, [notifications, onDisplayed])

  return <NotificationEntries notifications={notifications} />
}
