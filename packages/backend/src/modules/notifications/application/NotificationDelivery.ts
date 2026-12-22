import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Array as Arr, Context, type DateTime, Effect, Layer } from 'effect'
import { UserLockService } from '~backend/modules/identity/public.js'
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
      const userLockService = yield* UserLockService
      const notificationRepository = yield* NotificationRepository

      return NotificationDelivery.of({
        deliver: Effect.fn('NotificationDelivery.deliver')(
          function* (recipientIds, content, createdAt) {
            const accountIds = yield* userLockService.lockUsersNotPendingDeletion(recipientIds)

            if (Arr.isReadonlyArrayNonEmpty(accountIds)) {
              yield* notificationRepository.add(accountIds, content, createdAt)
            }
          },
        ),
      })
    }),
  )
}
