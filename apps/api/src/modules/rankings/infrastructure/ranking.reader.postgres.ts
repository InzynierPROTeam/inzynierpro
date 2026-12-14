import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toRankingReadError } from '../application/errors.js'
import { RankingReader } from '../application/ranking.reader.js'
import { makeRankingStatements } from './ranking.statements.postgres.js'

export const RankingReaderLive = Layer.effect(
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
