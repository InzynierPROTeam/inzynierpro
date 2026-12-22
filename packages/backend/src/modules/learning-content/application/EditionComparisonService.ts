import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, Effect, Layer, Option } from 'effect'

import type { EditionPair, FragmentVersionPair } from '../domain/edition-impact.model.js'
import { compareEditionFragments } from '../domain/edition-impact.rules.js'
import { SourceConflict, UnknownReferenceDocument } from '../domain/errors.js'
import type { LearningContentReadError } from './errors.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { SourceReader } from './source.reader.js'

export class EditionComparisonService extends Context.Service<
  EditionComparisonService,
  {
    readonly compare: (pair: EditionPair) => Effect.Effect<
      {
        readonly documentId: ReferenceDocumentId
        readonly published: boolean
        readonly fragments: ReadonlyArray<FragmentVersionPair>
      },
      LearningContentReadError | SourceConflict | UnknownReferenceDocument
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
