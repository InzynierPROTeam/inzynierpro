import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { NotificationReader } from './ports/NotificationReader.js'

export const execute = Effect.fn('GetUnreadNotificationCountQuery.execute')(function* (
  actorId: UserId,
) {
  const notificationReader = yield* NotificationReader

  return yield* notificationReader.countUnread(actorId)
})
