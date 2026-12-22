import { Option } from 'effect'
import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SourceRepository } from '../application/SourceRepository.js'
import { makeSourceStatements } from './SourceStatements.js'

export const layer = Layer.effect(
  SourceRepository,
  Effect.gen(function* () {
    const statements = makeSourceStatements(yield* SqlClient.SqlClient)

    return SourceRepository.of({
      updateReport: Effect.fn('SourceRepository.updateReport')(function* (id, report) {
        yield* statements.updateReport({ id, report: Option.some(report) })
      }, InfrastructureError.wrap('SourceRepository')),
      lockEdition: Effect.fn('SourceRepository.lockEdition')(function* (id) {
        yield* statements.lockEdition(id)
      }, InfrastructureError.wrap('SourceRepository')),
      clearSections: Effect.fn('SourceRepository.clearSections')(function* (id) {
        yield* statements.clearSections(id)
      }, InfrastructureError.wrap('SourceRepository')),
      lockEliIdentifier: Effect.fn('SourceRepository.lockEliIdentifier')(function* (identifier) {
        yield* statements.lockEliIdentifier(identifier)
      }, InfrastructureError.wrap('SourceRepository')),
      recordOfficialFiles: Effect.fn('SourceRepository.recordOfficialFiles')(function* (
        editionId,
        files,
      ) {
        const rows = files.map(file => ({ ...file, editionId }))

        if (Arr.isArrayNonEmpty(rows)) {
          yield* statements.recordOfficialFiles(rows)
        }
      }, InfrastructureError.wrap('SourceRepository')),
      createEdition: Effect.fn('SourceRepository.createEdition')(function* (input) {
        return yield* statements.createEdition(input)
      }, InfrastructureError.wrap('SourceRepository')),
      editEdition: Effect.fn('SourceRepository.editEdition')(function* (input) {
        return yield* statements.editEdition(input)
      }, InfrastructureError.wrap('SourceRepository')),
      share: Effect.fn('SourceRepository.share')(function* (input) {
        return yield* statements.share(input)
      }, InfrastructureError.wrap('SourceRepository')),

      create: Effect.fn('SourceRepository.create')(function* (input) {
        return yield* statements.create(input)
      }, InfrastructureError.wrap('SourceRepository')),
      edit: Effect.fn('SourceRepository.edit')(function* (input) {
        return yield* statements.edit(input)
      }, InfrastructureError.wrap('SourceRepository')),
    })
  }),
)
