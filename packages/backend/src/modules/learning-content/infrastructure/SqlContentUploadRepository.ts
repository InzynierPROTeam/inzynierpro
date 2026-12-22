import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentUploadRepository } from '~backend/modules/learning-content/application/ContentUploadRepository.js'
import { toLearningContentWriteError } from '~backend/modules/learning-content/application/Errors.js'

import { makeContentUploadStatements } from './ContentUploadStatements.js'

export const layer = Layer.effect(
  ContentUploadRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentUploadStatements(sql)

    return ContentUploadRepository.of({
      trackStorageWrite: Effect.fn('ContentUploadRepository.trackStorageWrite')(function* (upload) {
        yield* statements.trackStorageWrite(upload)
      }, toLearningContentWriteError),
      create: Effect.fn('ContentUploadRepository.create')(function* (upload) {
        yield* statements.add(upload)
      }, toLearningContentWriteError),
      lock: Effect.fn('ContentUploadRepository.lock')(function* (assetId) {
        yield* statements.lock(assetId)
      }, toLearningContentWriteError),
      remove: Effect.fn('ContentUploadRepository.remove')(function* (assetId) {
        yield* statements.remove(assetId)
      }, toLearningContentWriteError),
    })
  }),
)
