import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentUploadReader } from '~backend/modules/learning-content/application/ContentUploadReader.js'
import { toLearningContentReadError } from '~backend/modules/learning-content/application/Errors.js'

import { makeContentUploadStatements } from './ContentUploadStatements.js'

export const layer = Layer.effect(
  ContentUploadReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentUploadStatements(sql)

    return ContentUploadReader.of({
      find: Effect.fn('ContentUploadReader.find')(function* (assetId) {
        return yield* statements.find(assetId)
      }, toLearningContentReadError),
      findStale: Effect.fn('ContentUploadReader.findStale')(function* (id, cutoff) {
        return yield* statements.findStale({ id, cutoff })
      }, toLearningContentReadError),
      createdBefore: Effect.fn('ContentUploadReader.createdBefore')(function* (cutoff, limit) {
        return yield* statements.findCreatedBefore({ until: cutoff, limit })
      }, toLearningContentReadError),
    })
  }),
)
