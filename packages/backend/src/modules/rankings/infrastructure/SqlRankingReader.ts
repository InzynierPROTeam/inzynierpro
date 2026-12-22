import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toRankingReadError } from '../application/Errors.js'
import { RankingReader } from '../application/RankingReader.js'
import { makeRankingStatements } from './RankingStatements.js'

export const layer = Layer.effect(
  RankingReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeRankingStatements(sql)

    return RankingReader.of({
      top: Effect.fn('RankingReader.top')(function* (period) {
        return yield* statements.findTop(period)
      }, toRankingReadError),
      rankedUser: Effect.fn('RankingReader.rankedUser')(function* (userId, period) {
        return yield* statements.findRankedUser({ userId, ...period })
      }, toRankingReadError),
    })
  }),
)
