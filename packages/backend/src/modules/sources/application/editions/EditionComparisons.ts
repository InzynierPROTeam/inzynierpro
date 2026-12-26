import { Context, DateTime, Effect, Layer, Option, Order } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EditionPair, FragmentVersionPair } from '../../domain/editions/EditionImpactModel.js'
import { compareEditionFragments } from '../../domain/editions/EditionImpactRules.js'
import { followRelocations, relocationChain } from '../../domain/editions/RelocationRules.js'
import { ReferenceDocumentNotFound, SourceConflict } from '../../domain/SourceErrors.js'
import type { SourceEdition } from '../../domain/SourceModel.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'

const editionOrder = Order.combine<SourceEdition>(
  Order.mapInput(DateTime.Order, edition => edition.effectiveFrom),
  Order.mapInput(Order.String, edition => edition.id),
)

export class EditionComparisons extends Context.Service<
  EditionComparisons,
  {
    readonly compare: (pair: EditionPair) => Effect.Effect<
      {
        readonly documentId: SourceEdition['documentId']
        readonly published: boolean
        readonly fragments: ReadonlyArray<FragmentVersionPair>
      },
      InfrastructureError | SourceConflict | ReferenceDocumentNotFound
    >
  }
>()('backend/sources/EditionComparisons') {
  static readonly layer = Layer.effect(
    EditionComparisons,
    Effect.gen(function* () {
      const referenceDocumentReader = yield* ReferenceDocumentReader
      const sourceReader = yield* SourceReader

      return EditionComparisons.of({
        compare: Effect.fn('Sources.EditionComparisons.compare')(function* ({
          fromEditionId,
          toEditionId,
        }) {
          const before = yield* sourceReader.edition(fromEditionId)
          const after = yield* sourceReader.edition(toEditionId)

          if (Option.isNone(before) || Option.isNone(after)) {
            return yield* new ReferenceDocumentNotFound()
          }

          const { documentId } = before.value

          if (fromEditionId === toEditionId || documentId !== after.value.documentId) {
            return yield* new SourceConflict()
          }

          const forwards = Order.isLessThan(editionOrder)(before.value, after.value)

          const [older, newer] = forwards
            ? [before.value, after.value]
            : [after.value, before.value]

          const relocations = followRelocations(
            relocationChain(
              older.id,
              yield* sourceReader.relocationsBetween(documentId, older, newer),
            ),
          )

          const fragments = compareEditionFragments(
            fromEditionId,
            yield* referenceDocumentReader.siblingOrderedEditionSections(fromEditionId),
            yield* referenceDocumentReader.siblingOrderedEditionSections(toEditionId),
            forwards ? relocations : [],
            forwards ? [] : relocations,
          )

          return {
            documentId,
            published:
              Option.isSome(before.value.publishedAt) && Option.isSome(after.value.publishedAt),
            fragments,
          }
        }),
      })
    }),
  )
}
