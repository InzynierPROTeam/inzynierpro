import {
  type DocumentEditionId,
  recordedRelocationsUse,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as EditionRules from '../../domain/editions/EditionRules.js'
import {
  EditionInUse,
  type ReferenceDocumentNotFound,
  type SourceConflict,
} from '../../domain/SourceErrors.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

export class EditionDiscarding extends Context.Service<
  EditionDiscarding,
  {
    readonly lockDiscardable: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<
      void,
      InfrastructureError | ReferenceDocumentNotFound | SourceConflict | EditionInUse
    >
    readonly discard: (editionId: DocumentEditionId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/sources/EditionDiscarding') {
  static readonly layer = Layer.effect(
    EditionDiscarding,
    Effect.gen(function* () {
      const editionRepository = yield* EditionRepository
      const eliBuildRepository = yield* EliBuildRepository
      const sourceReader = yield* SourceReader
      const referenceDocuments = yield* ReferenceDocuments

      return EditionDiscarding.of({
        lockDiscardable: Effect.fn('Sources.EditionDiscarding.lockDiscardable')(function* (id) {
          yield* editionRepository.lockEdition(id)
          yield* EditionRules.requireDraft(yield* referenceDocuments.requireEdition(id))

          if ((yield* sourceReader.relocationSources(id)).length > 0) {
            return yield* new EditionInUse({ reason: recordedRelocationsUse })
          }
        }),
        discard: Effect.fn('Sources.EditionDiscarding.discard')(function* (id) {
          yield* eliBuildRepository.removeEditionBuilds(id)
          yield* editionRepository.remove(id)
        }),
      })
    }),
  )
}
