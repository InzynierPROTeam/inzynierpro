import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Context, Layer, type DateTime, Effect } from 'effect'

import type { NotificationsWriteError } from './errors.js'
import { NotificationsRepository } from './notifications.repository.js'

export class BadgeNotificationsService extends Context.Service<
  BadgeNotificationsService,
  {
    readonly notifyBadgeEarned: (
      userId: UserId,
      badgeCode: BadgeCode,
      earnedAt: DateTime.Utc,
    ) => Effect.Effect<void, NotificationsWriteError>
  }
>()('api/modules/notifications/BadgeNotificationsService') {
  static readonly layer = Layer.effect(
    BadgeNotificationsService,
    Effect.gen(function* () {
      const notificationsRepository = yield* NotificationsRepository

      const notifyBadgeEarned = Effect.fn('BadgeNotificationsService.notifyBadgeEarned')(function* (
        userId: UserId,
        badgeCode: BadgeCode,
        earnedAt: DateTime.Utc,
      ) {
        yield* notificationsRepository.add(
          userId,
          { kind: badgeEarnedNotification, badgeCode },
          earnedAt,
        )
      })

      return BadgeNotificationsService.of({ notifyBadgeEarned })
    }),
  )
}
