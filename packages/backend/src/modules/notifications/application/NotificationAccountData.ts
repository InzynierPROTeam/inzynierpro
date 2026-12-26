import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { NotificationRepository } from './ports/NotificationRepository.js'

export class NotificationAccountData extends Context.Service<
  NotificationAccountData,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/notifications/NotificationAccountData') {
  static readonly layer = Layer.effect(
    NotificationAccountData,
    Effect.gen(function* () {
      const notificationRepository = yield* NotificationRepository

      return NotificationAccountData.of({
        forgetAccount: Effect.fn('Notifications.NotificationAccountData.forgetAccount')(userId =>
          notificationRepository.deleteByRecipient(userId),
        ),
      })
    }),
  )
}
