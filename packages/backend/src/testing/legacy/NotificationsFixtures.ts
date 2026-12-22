import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { DateTime } from 'effect'
import { BadgeNotificationsService } from '~backend/modules/notifications/application/BadgeNotificationsService.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

export const addFixtureBadgeNotification = (
  userId: UserId,
  badgeCode: BadgeCode,
  earnedAt: string,
) =>
  runFixture(
    BadgeNotificationsService.use(badgeNotificationsService =>
      badgeNotificationsService.notifyBadgeEarned(userId, badgeCode, DateTime.makeUnsafe(earnedAt)),
    ),
  )
