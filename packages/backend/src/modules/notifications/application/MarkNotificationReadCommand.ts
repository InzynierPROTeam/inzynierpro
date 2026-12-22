import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect, Option } from 'effect'

import { NotificationNotFound } from '../domain/NotificationErrors.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

type Input = {
  readonly actorId: UserId
  readonly notificationId: NotificationId
}

export const execute = Effect.fn('MarkNotificationReadCommand.execute')(function* (input: Input) {
  const notificationRepository = yield* NotificationRepository
  const readAt = yield* DateTime.now

  const unreadCount = yield* notificationRepository.markRead(
    input.actorId,
    input.notificationId,
    readAt,
  )

  if (Option.isNone(unreadCount)) {
    return yield* new NotificationNotFound()
  }

  return unreadCount.value
})
