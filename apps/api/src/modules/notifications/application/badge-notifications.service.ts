import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { type DateTime, Effect } from 'effect'

import { NotificationsRepository } from './notifications.repository.js'

export const notifyBadgeEarned = Effect.fn('Notifications.notifyBadgeEarned')(function* (
  userId: UserId,
  badgeCode: BadgeCode,
  earnedAt: DateTime.Utc,
) {
  const notificationsRepository = yield* NotificationsRepository

  yield* notificationsRepository.add(userId, { kind: badgeEarnedNotification, badgeCode }, earnedAt)
})
