import type { UserId } from '@inzpro/domain/modules/identity/user'
import { notificationKeys } from '@inzpro/queries/modules/notifications/keys'
import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiHttpClient } from '~platform/lib/api-client'

import { sendNotificationRead } from '../actions'

export const useMarkNotificationRead = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: sendNotificationRead,
    onSuccess: unread =>
      client.setQueryData(
        unreadNotificationCountQueryOptions(apiHttpClient, userId).queryKey,
        unread,
      ),
    onError: () =>
      toast.add({
        type: 'error',
        title: 'Nie udało się oznaczyć powiadomienia. Spróbuj ponownie.',
      }),
    onSettled: () =>
      client.invalidateQueries({
        queryKey: notificationKeys.getNotificationsInfinite(userId, { query: {} }),
      }),
  })
}
