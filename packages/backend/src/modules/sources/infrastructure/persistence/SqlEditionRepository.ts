import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { SearchIndex } from '~backend/modules/search/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EditionRepository } from '../../application/ports/EditionRepository.js'
import { makeSourceWriteStatements } from './SourceWriteStatements.js'

const sectionBatchSize = 500

export const layer = Layer.effect(
  EditionRepository,
  Effect.gen(function* () {
    const searchIndex = yield* SearchIndex
    const statements = makeSourceWriteStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('EditionRepository')

    return EditionRepository.of({
      lockEdition: Effect.fn('Sources.SqlEditionRepository.lockEdition')(function* (id) {
        yield* statements.lockEdition(id)
      }, wrap),
      create: Effect.fn('Sources.SqlEditionRepository.create')(function* (input) {
        return yield* statements.createEdition(input)
      }, wrap),
      edit: Effect.fn('Sources.SqlEditionRepository.edit')(function* (input) {
        yield* statements.editEdition(input)
      }, wrap),
      share: Effect.fn('Sources.SqlEditionRepository.share')(function* (input) {
        yield* statements.share(input)
      }, wrap),
      remove: Effect.fn('Sources.SqlEditionRepository.remove')(function* (id) {
        yield* statements.clearRelocations(id)
        yield* statements.clearOfficialFiles(id)
        yield* statements.clearSections(id)
        yield* statements.removeEdition(id)
      }, wrap),
      publish: Effect.fn('Sources.SqlEditionRepository.publish')(function* (id) {
        yield* statements.publish(id)
      }, wrap),
      makeCurrent: Effect.fn('Sources.SqlEditionRepository.makeCurrent')(function* (
        documentId,
        id,
      ) {
        yield* statements.makeCurrent({ id: documentId, currentEditionId: Option.some(id) })
        yield* searchIndex.edition(documentId)
      }, wrap),
      replaceSections: Effect.fn('Sources.SqlEditionRepository.replaceSections')(function* (
        id,
        sections,
      ) {
        yield* statements.clearSections(id)

        const rows = sections.map(section => ({ ...section, editionId: id }))

        for (const batch of Arr.chunksOf(rows, sectionBatchSize)) {
          yield* statements.addSections(batch)
        }
      }, wrap),
      recordOfficialFiles: Effect.fn('Sources.SqlEditionRepository.recordOfficialFiles')(function* (
        editionId,
        files,
      ) {
        const rows = files.map(file => ({ ...file, editionId }))

        if (Arr.isArrayNonEmpty(rows)) {
          yield* statements.recordOfficialFiles(rows)
        }
      }, wrap),
      addRelocation: Effect.fn('Sources.SqlEditionRepository.addRelocation')(function* (
        editionId,
        fromEditionId,
        relocation,
      ) {
        yield* statements.addRelocation({ ...relocation, editionId, fromEditionId })
      }, wrap),
      retargetRelocation: Effect.fn('Sources.SqlEditionRepository.retargetRelocation')(function* (
        editionId,
        { fromAddress, toAddress },
      ) {
        yield* statements.retargetRelocation({ editionId, fromAddress, toAddress })
      }, wrap),
      removeRelocation: Effect.fn('Sources.SqlEditionRepository.removeRelocation')(function* (
        editionId,
        fromAddress,
      ) {
        yield* statements.removeRelocation({ editionId, fromAddress })
      }, wrap),
    })
  }),
)
