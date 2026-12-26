import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { type EditionReviewLinks, WorkItemReader } from '../ports/WorkItemReader.js'

export class EditionReviewItems extends Context.Service<
  EditionReviewItems,
  {
    readonly links: (
      id: WorkItemId,
    ) => Effect.Effect<EditionReviewLinks, InfrastructureError | WorkItemNotFound>
  }
>()('backend/editorial-work/EditionReviewItems') {
  static readonly layer = Layer.effect(
    EditionReviewItems,
    Effect.gen(function* () {
      const workItemReader = yield* WorkItemReader

      return EditionReviewItems.of({
        links: Effect.fn('EditorialWork.EditionReviewItems.links')(function* (id) {
          const links = yield* workItemReader.editionReview(id)

          if (Option.isNone(links)) {
            return yield* new WorkItemNotFound()
          }

          return links.value
        }),
      })
    }),
  )
}
