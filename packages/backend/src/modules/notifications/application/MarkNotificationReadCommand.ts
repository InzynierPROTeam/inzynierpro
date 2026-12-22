import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect } from 'effect'

import { NotificationNotFound } from '../domain/Errors.js'
import { NotificationsReader } from './NotificationsReader.js'
import { NotificationsRepository } from './NotificationsRepository.js'

export const markNotificationRead = Effect.fn('Notifications.markNotificationRead')(function* (
  userId: UserId,
  notificationId: NotificationId,
) {
  const notificationsRepository = yield* NotificationsRepository
  const notificationsReader = yield* NotificationsReader

  if (!(yield* notificationsRepository.markRead(userId, notificationId, yield* DateTime.now))) {
    return yield* new NotificationNotFound()
  }

  return yield* notificationsReader.unreadCount(userId)
})
