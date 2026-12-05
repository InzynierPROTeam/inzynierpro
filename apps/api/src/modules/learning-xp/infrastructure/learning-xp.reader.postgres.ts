import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { badgeXpReason, XpAwardCount, XpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeCursorPaginator } from '~api/lib/cursor-pagination.js'

import { XpReadError } from '../application/errors.js'
import { XpReader } from '../application/learning-xp.reader.js'
import { EarnedBadge } from '../domain/learning-reward.model.js'
import { XpPeriodTotal } from '../domain/learning-xp.model.js'

const XpHistoryRow = Schema.Struct({
  reason: XpReason,
  badgeCode: Schema.OptionFromNullOr(BadgeCode),
  xp: LearningXp,
  awardCount: XpAwardCount,
  lastAwardedAt: DateTimeUtc,
})

export const XpReaderLive = Layer.effect(
  XpReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const historyPage = makeCursorPaginator(
      sql,
      Schema.Struct({ lastAwardedAt: DateTimeUtc, reason: XpReason, badgeKey: Schema.String }),
      [
        ['lastAwardedAt', sql`last_awarded_at`, 'desc'],
        ['reason', sql`reason`, 'desc'],
        ['badgeKey', sql`badge_key`, 'desc'],
      ],
    )

    return XpReader.of({
      periodTotal: Effect.fn('XpReader.periodTotal')(
        function* (userId, period) {
          const rows =
            yield* sql`SELECT total,reached_at FROM user_period_xp WHERE user_id=${userId} AND period_kind=${period.kind} AND period_key=${period.key} LIMIT 1`

          const data = yield* Schema.decodeUnknownEffect(Schema.Array(XpPeriodTotal))(rows)

          return Arr.head(data)
        },
        Effect.mapError(cause => new XpReadError({ cause })),
      ),
      earnedBadges: Effect.fn('XpReader.earnedBadges')(
        function* (userId) {
          const rows =
            yield* sql`SELECT badge_code AS code,awarded_at AS earned_at FROM xp_events WHERE user_id=${userId} AND reason=${badgeXpReason} ORDER BY awarded_at,badge_code`

          return yield* Schema.decodeUnknownEffect(Schema.Array(EarnedBadge))(rows)
        },
        Effect.mapError(cause => new XpReadError({ cause })),
      ),
      history: Effect.fn('XpReader.history')(
        function* (userId, request) {
          return yield* historyPage(
            request,
            window =>
              sql`SELECT reason,badge_code,xp,award_count,last_awarded_at FROM (
 SELECT reason,badge_code,coalesce(badge_code,'') AS badge_key,sum(amount)::integer AS xp,count(*)::integer AS award_count,max(awarded_at) AS last_awarded_at
 FROM xp_events WHERE user_id=${userId}
 GROUP BY (awarded_at AT TIME ZONE 'Europe/Warsaw')::date,reason,badge_code
) history WHERE ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(XpHistoryRow))),
              ),
            row => ({
              lastAwardedAt: row.lastAwardedAt,
              reason: row.reason,
              badgeKey: Option.getOrElse(row.badgeCode, () => ''),
            }),
          )
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new XpReadError({ cause })),
          SchemaError: cause => Effect.fail(new XpReadError({ cause })),
        }),
      ),
    })
  }),
)
