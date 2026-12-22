import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { Button } from '@inzpro/ui/components/button'
import { CheckCheck } from 'lucide-react'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { useMarkAllNotificationsRead } from '../hooks/useMarkAllNotificationsRead'

export const MarkAllNotificationsReadButton = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const unread = useHydratedQueryData(unreadNotificationCountQueryOptions(apiHttpClient, user.id))
  const markAllRead = useMarkAllNotificationsRead(user.id)

  return (
    <Button
      variant="outline"
      disabled={markAllRead.isPending || (unread?.unreadCount ?? 0) === 0}
      onClick={() => markAllRead.mutate()}
    >
      <CheckCheck />
      Oznacz wszystkie jako przeczytane
    </Button>
  )
}
