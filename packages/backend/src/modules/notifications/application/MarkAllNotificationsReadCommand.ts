import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'

import { NotificationsReader } from './NotificationsReader.js'
import { NotificationsRepository } from './NotificationsRepository.js'

export const markAllNotificationsRead = Effect.fn('Notifications.markAllNotificationsRead')(
  function* (userId: UserId) {
    const notificationsRepository = yield* NotificationsRepository
    const notificationsReader = yield* NotificationsReader

    yield* notificationsRepository.markAllRead(userId, yield* DateTime.now)

    return yield* notificationsReader.unreadCount(userId)
  },
)
