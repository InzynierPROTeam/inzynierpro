import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { notificationKeys } from '@inzpro/queries/modules/notifications/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sendNotificationRead } from '../actions'

const rejectedResult = 'rejected'

export const useMarkDisplayedNotificationsReadMutation = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: async (ids: ReadonlyArray<NotificationId>) => {
      const results = await Promise.allSettled(
        ids.map(notificationId => sendNotificationRead({ params: { notificationId } })),
      )

      const failure = results.find(result => result.status === rejectedResult)

      if (failure) {
        throw failure.reason
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey: notificationKeys.account(userId) }),
  })
}
