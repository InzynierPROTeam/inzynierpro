import type { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'

export class SyllabusReviewItems extends Context.Service<
  SyllabusReviewItems,
  {
    readonly editionOf: (
      id: WorkItemId,
    ) => Effect.Effect<SyllabusEditionId, InfrastructureError | WorkItemNotFound>
  }
>()('backend/editorial-work/SyllabusReviewItems') {
  static readonly layer = Layer.effect(
    SyllabusReviewItems,
    Effect.gen(function* () {
      const workItemReader = yield* WorkItemReader

      return SyllabusReviewItems.of({
        editionOf: Effect.fn('EditorialWork.SyllabusReviewItems.editionOf')(function* (id) {
          const editionId = yield* workItemReader.syllabusReview(id)

          if (Option.isNone(editionId)) {
            return yield* new WorkItemNotFound()
          }

          return editionId.value
        }),
      })
    }),
  )
}
