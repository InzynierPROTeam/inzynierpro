import type { UserId } from '@inzpro/domain/modules/identity/user'
import { materialUpdateNotification } from '@inzpro/domain/modules/notifications/notification'
import { type DateTime, Effect } from 'effect'

import type { NewMaterialUpdateNotification } from '../domain/notification.model.js'
import { NotificationsRepository } from './notifications.repository.js'

export const notifyMaterialUpdate = Effect.fn('Notifications.notifyMaterialUpdate')(function* (
  userIds: ReadonlyArray<UserId>,
  materialUpdate: Omit<NewMaterialUpdateNotification, 'kind'>,
  createdAt: DateTime.Utc,
) {
  const notificationsRepository = yield* NotificationsRepository

  yield* notificationsRepository.addToEach(
    userIds,
    { kind: materialUpdateNotification, ...materialUpdate },
    createdAt,
  )
})
