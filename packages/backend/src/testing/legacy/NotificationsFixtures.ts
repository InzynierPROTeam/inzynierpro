import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { DateTime } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

export const addFixtureBadgeNotification = (
  userId: UserId,
  badgeCode: BadgeCode,
  earnedAt: string,
) =>
  runFixture(
    NotificationDelivery.use(notificationDelivery =>
      notificationDelivery.deliver(
        [userId],
        { kind: badgeEarnedNotification, badgeCode },
        DateTime.makeUnsafe(earnedAt),
      ),
    ),
  )
