import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentUploadRepository } from '~backend/modules/learning-content/application/ContentUploadRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeContentUploadStatements } from './ContentUploadStatements.js'

export const layer = Layer.effect(
  ContentUploadRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentUploadStatements(sql)

    return ContentUploadRepository.of({
      trackStorageWrite: Effect.fn('ContentUploadRepository.trackStorageWrite')(function* (upload) {
        yield* statements.trackStorageWrite(upload)
      }, InfrastructureError.wrap('ContentUploadRepository')),
      create: Effect.fn('ContentUploadRepository.create')(function* (upload) {
        yield* statements.add(upload)
      }, InfrastructureError.wrap('ContentUploadRepository')),
      lock: Effect.fn('ContentUploadRepository.lock')(function* (assetId) {
        yield* statements.lock(assetId)
      }, InfrastructureError.wrap('ContentUploadRepository')),
      remove: Effect.fn('ContentUploadRepository.remove')(function* (assetId) {
        yield* statements.remove(assetId)
      }, InfrastructureError.wrap('ContentUploadRepository')),
    })
  }),
)
