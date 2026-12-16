import { Option } from 'effect'
import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toLearningContentWriteError } from '../application/errors.js'
import { SourceRepository } from '../application/source.repository.js'
import { makeSourceStatements } from './source.statements.postgres.js'

export const layer = Layer.effect(
  SourceRepository,
  Effect.gen(function* () {
    const statements = makeSourceStatements(yield* SqlClient.SqlClient)

    return SourceRepository.of({
      updateReport: Effect.fn('SourceRepository.updateReport')(function* (id, report) {
        yield* statements.updateReport({ id, report: Option.some(report) })
      }, toLearningContentWriteError),
      lockEdition: Effect.fn('SourceRepository.lockEdition')(function* (id) {
        yield* statements.lockEdition(id)
      }, toLearningContentWriteError),
      clearSections: Effect.fn('SourceRepository.clearSections')(function* (id) {
        yield* statements.clearSections(id)
      }, toLearningContentWriteError),
      lockEliIdentifier: Effect.fn('SourceRepository.lockEliIdentifier')(function* (identifier) {
        yield* statements.lockEliIdentifier(identifier)
      }, toLearningContentWriteError),
      recordOfficialFiles: Effect.fn('SourceRepository.recordOfficialFiles')(function* (
        editionId,
        files,
      ) {
        const rows = files.map(file => ({ ...file, editionId }))

        if (Arr.isArrayNonEmpty(rows)) {
          yield* statements.recordOfficialFiles(rows)
        }
      }, toLearningContentWriteError),
      createEdition: Effect.fn('SourceRepository.createEdition')(function* (input) {
        return yield* statements.createEdition(input)
      }, toLearningContentWriteError),
      editEdition: Effect.fn('SourceRepository.editEdition')(function* (input) {
        return yield* statements.editEdition(input)
      }, toLearningContentWriteError),
      share: Effect.fn('SourceRepository.share')(function* (input) {
        return yield* statements.share(input)
      }, toLearningContentWriteError),

      create: Effect.fn('SourceRepository.create')(function* (input) {
        return yield* statements.create(input)
      }, toLearningContentWriteError),
      edit: Effect.fn('SourceRepository.edit')(function* (input) {
        return yield* statements.edit(input)
      }, toLearningContentWriteError),
    })
  }),
)
