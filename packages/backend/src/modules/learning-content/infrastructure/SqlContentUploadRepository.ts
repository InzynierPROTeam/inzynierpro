import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentUploadRepository } from '~api/modules/learning-content/application/content-upload.repository.js'
import { toLearningContentWriteError } from '~api/modules/learning-content/application/errors.js'

import { makeContentUploadStatements } from './content-upload.statements.postgres.js'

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
