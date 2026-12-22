import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { NotificationReader, type NotificationPageRequest } from './ports/NotificationReader.js'

type Input = NotificationPageRequest & {
  readonly actorId: UserId
}

export const execute = Effect.fn('GetNotificationsQuery.execute')(function* ({
  actorId,
  ...request
}: Input) {
  const notificationReader = yield* NotificationReader

  return yield* notificationReader.findPage(actorId, request)
})
