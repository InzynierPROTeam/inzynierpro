import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'

import type { NotificationsWriteError } from './errors.js'
import { NotificationsRepository } from './notifications.repository.js'

export class NotificationsDataService extends Context.Service<
  NotificationsDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, NotificationsWriteError>
  }
>()('api/modules/notifications/NotificationsDataService') {
  static readonly layer = Layer.effect(
    NotificationsDataService,
    Effect.gen(function* () {
      const notificationsRepository = yield* NotificationsRepository

      return NotificationsDataService.of({
        forgetAccount: Effect.fn('NotificationsDataService.forgetAccount')(userId =>
          notificationsRepository.deleteAccountNotifications(userId),
        ),
      })
    }),
  )
}
