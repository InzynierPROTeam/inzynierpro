import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'

import { NotificationReader } from './ports/NotificationReader.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

export const execute = Effect.fn('Notifications.MarkAllNotificationsReadCommand.execute')(
  function* (userId: UserId) {
    const notificationRepository = yield* NotificationRepository

    const notificationReader = yield* NotificationReader

    yield* notificationRepository.markAllRead(userId, yield* DateTime.now)

    return yield* notificationReader.countUnread(userId)
  },
)
