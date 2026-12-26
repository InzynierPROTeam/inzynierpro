import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReviewQueueReader } from '../../../application/ports/ReviewQueueReader.js'
import { makeReviewReadStatements } from '../ReviewReadStatements.js'

export const layer = Layer.effect(
  ReviewQueueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeReviewReadStatements(sql)

    return ReviewQueueReader.of({
      queue: Effect.fn('OralStudy.SqlReviewQueueReader.queue')(
        (userId, pathId, categoryId, { today, at }, reportedIn) =>
          statements.findQueue({ userId, pathId, categoryId, reportedIn, today, at }),
        InfrastructureError.wrap('ReviewQueueReader'),
      ),
      candidates: Effect.fn('OralStudy.SqlReviewQueueReader.candidates')(
        (userId, pathId, categoryId, { today, at }, limit, reportedIn) =>
          statements.findCandidates({
            userId,
            pathId,
            categoryId,
            reportedIn,
            today,
            at,
            limit,
          }),
        InfrastructureError.wrap('ReviewQueueReader'),
      ),
    })
  }),
)
