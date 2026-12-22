import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EditionPair, FragmentVersionPair } from '../domain/EditionImpactModel.js'
import { compareEditionFragments } from '../domain/EditionImpactRules.js'
import { SourceConflict, UnknownReferenceDocument } from '../domain/Errors.js'
import { ReferenceDocumentReader } from './ReferenceDocumentReader.js'
import { SourceReader } from './SourceReader.js'

export class EditionComparisonService extends Context.Service<
  EditionComparisonService,
  {
    readonly compare: (pair: EditionPair) => Effect.Effect<
      {
        readonly documentId: ReferenceDocumentId
        readonly published: boolean
        readonly fragments: ReadonlyArray<FragmentVersionPair>
      },
      InfrastructureError | SourceConflict | UnknownReferenceDocument
    >
  }
>()('api/modules/learning-content/EditionComparisonService') {
  static readonly layer = Layer.effect(
    EditionComparisonService,
    Effect.gen(function* () {
      const referenceDocumentReader = yield* ReferenceDocumentReader
      const sourceReader = yield* SourceReader

      return EditionComparisonService.of({
        compare: Effect.fn('EditionComparisonService.compare')(function* (pair) {
          const { fromEditionId, toEditionId } = pair
          const before = yield* sourceReader.edition(fromEditionId)
          const after = yield* sourceReader.edition(toEditionId)

          if (Option.isNone(before) || Option.isNone(after)) {
            return yield* new UnknownReferenceDocument()
          }

          if (fromEditionId === toEditionId || before.value.documentId !== after.value.documentId) {
            return yield* new SourceConflict()
          }

          const previous =
            yield* referenceDocumentReader.siblingOrderedEditionSections(fromEditionId)

          const next = yield* referenceDocumentReader.siblingOrderedEditionSections(toEditionId)

          const forward = yield* sourceReader.recordedRelocations(fromEditionId, toEditionId)
          const backward = yield* sourceReader.recordedRelocations(toEditionId, fromEditionId)

          const fragments = compareEditionFragments(
            fromEditionId,
            previous,
            next,
            forward,
            backward,
          )

          return {
            documentId: before.value.documentId,
            published:
              Option.isSome(before.value.publishedAt) && Option.isSome(after.value.publishedAt),
            fragments,
          }
        }),
      })
    }),
  )
}
