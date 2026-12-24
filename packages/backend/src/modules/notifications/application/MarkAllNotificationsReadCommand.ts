import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'

import { NotificationReader } from './ports/NotificationReader.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

export const execute = Effect.fn('MarkAllNotificationsReadCommand.execute')(function* (
  actorId: UserId,
) {
  const notificationRepository = yield* NotificationRepository

  const notificationReader = yield* NotificationReader

  yield* notificationRepository.markAllRead(actorId, yield* DateTime.now)

  return yield* notificationReader.countUnread(actorId)
})
