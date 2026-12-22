import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'

import { toXpReadError } from '../application/Errors.js'
import { XpReader } from '../application/LearningXpReader.js'
import { makeXpStatements } from './LearningXpStatements.js'

export const layer = Layer.effect(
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
