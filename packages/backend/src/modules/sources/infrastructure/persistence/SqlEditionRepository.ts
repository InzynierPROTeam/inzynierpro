import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EditionRepository } from '../../application/ports/EditionRepository.js'
import { makeSourceWriteStatements } from './SourceWriteStatements.js'

const sectionBatchSize = 500

export const layer = Layer.effect(
  EditionRepository,
  Effect.gen(function* () {
    const statements = makeSourceWriteStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('EditionRepository')

    return EditionRepository.of({
      lockEdition: Effect.fn('SqlEditionRepository.lockEdition')(function* (id) {
        yield* statements.lockEdition(id)
      }, wrap),
      create: Effect.fn('SqlEditionRepository.create')(function* (input) {
        return yield* statements.createEdition(input)
      }, wrap),
      edit: Effect.fn('SqlEditionRepository.edit')(function* (input) {
        yield* statements.editEdition(input)
      }, wrap),
      share: Effect.fn('SqlEditionRepository.share')(function* (input) {
        yield* statements.share(input)
      }, wrap),
      publish: Effect.fn('SqlEditionRepository.publish')(function* (id) {
        yield* statements.publish(id)
      }, wrap),
      makeCurrent: Effect.fn('SqlEditionRepository.makeCurrent')(function* (documentId, id) {
        yield* statements.makeCurrent({ id: documentId, currentEditionId: Option.some(id) })
      }, wrap),
      replaceSections: Effect.fn('SqlEditionRepository.replaceSections')(function* (id, sections) {
        yield* statements.clearSections(id)

        const rows = sections.map(section => ({ ...section, editionId: id }))

        for (const batch of Arr.chunksOf(rows, sectionBatchSize)) {
          yield* statements.addSections(batch)
        }
      }, wrap),
      recordOfficialFiles: Effect.fn('SqlEditionRepository.recordOfficialFiles')(function* (
        editionId,
        files,
      ) {
        const rows = files.map(file => ({ ...file, editionId }))

        if (Arr.isArrayNonEmpty(rows)) {
          yield* statements.recordOfficialFiles(rows)
        }
      }, wrap),
      addRelocation: Effect.fn('SqlEditionRepository.addRelocation')(function* (
        editionId,
        fromEditionId,
        relocation,
      ) {
        yield* statements.addRelocation({ ...relocation, editionId, fromEditionId })
      }, wrap),
      retargetRelocation: Effect.fn('SqlEditionRepository.retargetRelocation')(function* (
        editionId,
        { fromAddress, toAddress },
      ) {
        yield* statements.retargetRelocation({ editionId, fromAddress, toAddress })
      }, wrap),
      removeRelocation: Effect.fn('SqlEditionRepository.removeRelocation')(function* (
        editionId,
        fromAddress,
      ) {
        yield* statements.removeRelocation({ editionId, fromAddress })
      }, wrap),
    })
  }),
)
