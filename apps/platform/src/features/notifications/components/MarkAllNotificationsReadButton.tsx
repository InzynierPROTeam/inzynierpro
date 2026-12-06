import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { Button } from '@inzpro/ui/components/button'
import { useQuery } from '@tanstack/react-query'
import { CheckCheck } from 'lucide-react'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useMarkAllNotificationsRead } from '../hooks/useMarkAllNotificationsRead'

export const MarkAllNotificationsReadButton = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { data } = useQuery(unreadNotificationCountQueryOptions(apiHttpClient, user.id))
  const markAllRead = useMarkAllNotificationsRead(user.id)

  return (
    <Button
      variant="outline"
      disabled={markAllRead.isPending || (data?.unreadCount ?? 0) === 0}
      onClick={() => markAllRead.mutate()}
    >
      <CheckCheck />
      Oznacz wszystkie jako przeczytane
    </Button>
  )
}
