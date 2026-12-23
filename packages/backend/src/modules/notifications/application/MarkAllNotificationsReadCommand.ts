import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'

import { NotificationRepository } from './ports/NotificationRepository.js'

export const execute = Effect.fn('MarkAllNotificationsReadCommand.execute')(function* (
  actorId: UserId,
) {
  const notificationRepository = yield* NotificationRepository

  yield* notificationRepository.markAllRead(actorId, yield* DateTime.now)
})
