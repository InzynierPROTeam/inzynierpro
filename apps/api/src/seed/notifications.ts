import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { notifyBadgeEarned } from '~api/modules/notifications/application/badge-notifications.service.js'
import { NotificationsRepositoryLive } from '~api/modules/notifications/infrastructure/notifications.repository.postgres.js'

const Presence = Schema.Tuple([Schema.Struct({ present: Schema.Boolean })])

const EarnedBadgeRow = Schema.Struct({ badgeCode: BadgeCode, awardedAt: DateTimeUtc })

export const seedDemoBadgeNotifications = Effect.fn('Seed.seedDemoBadgeNotifications')(function* (
  userId: UserId,
) {
  const sql = yield* SqlClient.SqlClient

  const [notifications] =
    yield* sql`SELECT EXISTS (SELECT 1 FROM notifications WHERE user_id=${userId}) AS present`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
    )

  if (notifications.present) {
    return
  }

  const badges =
    yield* sql`SELECT badge_code,awarded_at FROM xp_events WHERE user_id=${userId} AND badge_code IS NOT NULL ORDER BY awarded_at`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(EarnedBadgeRow))),
    )

  yield* Effect.forEach(badges, badge =>
    notifyBadgeEarned(userId, badge.badgeCode, badge.awardedAt),
  ).pipe(Effect.provide(NotificationsRepositoryLive))
})
