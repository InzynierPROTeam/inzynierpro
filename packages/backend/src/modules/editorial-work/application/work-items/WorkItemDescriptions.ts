import { maximumPageLimit, PageLimit } from '@inzpro/domain/common/pagination'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { WorkItemDescription } from '../../domain/WorkItem.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'

const allQuestions = { limit: PageLimit.make(maximumPageLimit) }

export class WorkItemDescriptions extends Context.Service<
  WorkItemDescriptions,
  {
    readonly describe: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<WorkItemDescription>, InfrastructureError>
  }
>()('backend/editorial-work/WorkItemDescriptions') {
  static readonly layer = Layer.effect(
    WorkItemDescriptions,
    Effect.gen(function* () {
      const workItemReader = yield* WorkItemReader

      return WorkItemDescriptions.of({
        describe: Effect.fn('EditorialWork.WorkItemDescriptions.describe')(function* (id) {
          const found = yield* workItemReader.find(id)

          if (Option.isNone(found)) {
            return Option.none()
          }

          const targets = yield* workItemReader.targets(id, allQuestions)

          return Option.some({ item: found.value, questions: targets.data })
        }),
      })
    }),
  )
}
