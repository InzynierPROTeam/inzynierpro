import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReferenceDocumentRepository } from '../../application/ports/ReferenceDocumentRepository.js'
import { makeSourceWriteStatements } from './SourceWriteStatements.js'

export const layer = Layer.effect(
  ReferenceDocumentRepository,
  Effect.gen(function* () {
    const statements = makeSourceWriteStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('ReferenceDocumentRepository')

    return ReferenceDocumentRepository.of({
      lockEliIdentifier: Effect.fn('Sources.SqlReferenceDocumentRepository.lockEliIdentifier')(
        function* (identifier) {
          yield* statements.lockEliIdentifier(identifier)
        },
        wrap,
      ),
      create: Effect.fn('Sources.SqlReferenceDocumentRepository.create')(function* (input) {
        return yield* statements.create(input)
      }, wrap),
      edit: Effect.fn('Sources.SqlReferenceDocumentRepository.edit')(function* (input) {
        yield* statements.edit(input)
      }, wrap),
    })
  }),
)
