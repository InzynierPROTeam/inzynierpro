import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReviewQueueReader } from '../../../application/ports/ReviewQueueReader.js'
import { toCandidates } from '../CandidateStatements.js'
import { makeReviewReadStatements } from '../ReviewReadStatements.js'

export const layer = Layer.effect(
  ReviewQueueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeReviewReadStatements(sql)

    return ReviewQueueReader.of({
      queue: Effect.fn('WrittenStudy.SqlReviewQueueReader.queue')(
        (userId, pathId, documentId, { today, at }) =>
          statements.findQueue({ userId, pathId, documentId, today, at }),
        InfrastructureError.wrap('ReviewQueueReader'),
      ),
      candidates: Effect.fn('WrittenStudy.SqlReviewQueueReader.candidates')(function* (
        userId,
        pathId,
        documentId,
        { today, at },
        limit,
      ) {
        return toCandidates(
          yield* statements.findCandidates({ userId, pathId, documentId, today, at, limit }),
        )
      }, InfrastructureError.wrap('ReviewQueueReader')),
    })
  }),
)
