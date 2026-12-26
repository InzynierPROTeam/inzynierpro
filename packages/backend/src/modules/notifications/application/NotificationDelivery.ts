import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Array as Arr, Context, type DateTime, Effect, Layer } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NotificationContent } from '../domain/Notification.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

export class NotificationDelivery extends Context.Service<
  NotificationDelivery,
  {
    readonly deliver: (
      recipientIds: ReadonlyArray<UserId>,
      content: NotificationContent,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/notifications/NotificationDelivery') {
  static readonly layer = Layer.effect(
    NotificationDelivery,
    Effect.gen(function* () {
      const userLocks = yield* UserLocks
      const notificationRepository = yield* NotificationRepository

      return NotificationDelivery.of({
        deliver: Effect.fn('Notifications.NotificationDelivery.deliver')(
          function* (recipientIds, content, createdAt) {
            const accountIds = yield* userLocks.lockUsersNotPendingDeletion(recipientIds)

            if (Arr.isReadonlyArrayNonEmpty(accountIds)) {
              yield* notificationRepository.add(accountIds, content, createdAt)
            }
          },
        ),
      })
    }),
  )
}
