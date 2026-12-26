import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { RankingReader } from '../../application/ports/RankingReader.js'
import { makeRankingReadStatements } from './RankingReadStatements.js'

export const layer = Layer.effect(
  RankingReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeRankingReadStatements(sql)

    return RankingReader.of({
      standings: Effect.fn('Gamification.SqlRankingReader.standings')(function* (period, viewerId) {
        const rows = yield* statements.findStandings({ viewerId, ...period })

        return {
          top: rows.flatMap(({ isViewerRow, ...ranked }) => (isViewerRow ? [] : [ranked])),
          viewer: Option.map(
            Arr.findFirst(rows, ({ isViewerRow }) => isViewerRow),
            ({ isViewerRow: _isViewerRow, ...ranked }) => ranked,
          ),
        }
      }, InfrastructureError.wrap('RankingReader')),
    })
  }),
)
