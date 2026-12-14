import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'

import { toXpReadError } from '../application/errors.js'
import { XpReader } from '../application/learning-xp.reader.js'
import { makeXpStatements } from './learning-xp.statements.postgres.js'

export const XpReaderLive = Layer.effect(
  XpReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeXpStatements(sql)

    return XpReader.of({
      periodTotal: Effect.fn('XpReader.periodTotal')(function* (userId, period) {
        return yield* statements.findPeriodTotal({ userId, ...period })
      }, toXpReadError),
      earnedBadges: Effect.fn('XpReader.earnedBadges')(function* (userId) {
        return yield* statements.findEarnedBadges(userId)
      }, toXpReadError),
      history: Effect.fn('XpReader.history')(function* (userId, request) {
        const page = yield* statements.paginateHistory({ userId }, request)

        return mapCursorPage(page, ({ badgeKey: _badgeKey, ...entry }) => entry)
      }, toXpReadError),
    })
  }),
)
