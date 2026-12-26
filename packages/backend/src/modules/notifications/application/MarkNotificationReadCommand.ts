import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect } from 'effect'

import { NotificationNotFound } from './NotificationErrors.js'
import { NotificationReader } from './ports/NotificationReader.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

type Input = {
  readonly userId: UserId
  readonly notificationId: NotificationId
}

export const execute = Effect.fn('Notifications.MarkNotificationReadCommand.execute')(function* (
  input: Input,
) {
  const notificationRepository = yield* NotificationRepository
  const notificationReader = yield* NotificationReader
  const readAt = yield* DateTime.now

  const marked = yield* notificationRepository.markRead(input.userId, input.notificationId, readAt)

  if (!marked) {
    return yield* new NotificationNotFound()
  }

  return yield* notificationReader.countUnread(input.userId)
})
