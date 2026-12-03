import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { DateTime } from 'effect'
import { notifyBadgeEarned } from '~api/modules/notifications/application/badge-notifications.service.js'
import { runFixture } from '~api/test/run-fixture.js'

export const addFixtureBadgeNotification = (
  userId: UserId,
  badgeCode: BadgeCode,
  earnedAt: string,
) => runFixture(notifyBadgeEarned(userId, badgeCode, DateTime.makeUnsafe(earnedAt)))
