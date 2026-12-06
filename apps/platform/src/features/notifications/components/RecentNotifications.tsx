import { SuspenseQuery } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import { panelNotificationsQueryOptions } from '../utils'
import { NotificationEntries } from './NotificationEntries'
import { NotificationsListEmpty } from './NotificationsList'

export const RecentNotifications = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={panelNotificationsQueryOptions(user.id)}
      isDataEmpty={({ data }) => data.length === 0}
      noDataFallback={<NotificationsListEmpty />}
    >
      {({ data }) => <NotificationEntries notifications={data} />}
    </SuspenseQuery>
  )
}
