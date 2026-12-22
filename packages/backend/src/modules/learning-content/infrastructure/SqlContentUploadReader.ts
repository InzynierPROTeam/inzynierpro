import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentUploadReader } from '~backend/modules/learning-content/application/ContentUploadReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeContentUploadStatements } from './ContentUploadStatements.js'

export const layer = Layer.effect(
  ContentUploadReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentUploadStatements(sql)

    return ContentUploadReader.of({
      find: Effect.fn('ContentUploadReader.find')(function* (assetId) {
        return yield* statements.find(assetId)
      }, InfrastructureError.wrap('ContentUploadReader')),
      findStale: Effect.fn('ContentUploadReader.findStale')(function* (id, cutoff) {
        return yield* statements.findStale({ id, cutoff })
      }, InfrastructureError.wrap('ContentUploadReader')),
      createdBefore: Effect.fn('ContentUploadReader.createdBefore')(function* (cutoff, limit) {
        return yield* statements.findCreatedBefore({ until: cutoff, limit })
      }, InfrastructureError.wrap('ContentUploadReader')),
    })
  }),
)
