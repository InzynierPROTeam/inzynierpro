import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import {
  workKindSyllabusReview,
  workStatusDone,
  workStatusOpen,
  workTargetSyllabusEdition,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { workKinds } from '../../domain/WorkItemKinds.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'

export class SyllabusReviewWork extends Context.Service<
  SyllabusReviewWork,
  {
    readonly register: (editionId: SyllabusEditionId) => Effect.Effect<void, InfrastructureError>
    readonly finish: (
      actorId: UserId,
      editionId: SyllabusEditionId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/SyllabusReviewWork') {
  static readonly layer = Layer.effect(
    SyllabusReviewWork,
    Effect.gen(function* () {
      const workItemRepository = yield* WorkItemRepository
      const workItems = yield* WorkItems

      return SyllabusReviewWork.of({
        register: Effect.fn('EditorialWork.SyllabusReviewWork.register')(function* (editionId) {
          yield* workItemRepository.lockTarget(editionId)

          if ((yield* workItemRepository.lockSyllabusReviews(editionId)).length > 0) {
            return
          }

          const id = yield* workItemRepository.create({
            kind: workKindSyllabusReview,
            title: Option.none(),
            description: '',
            priority: workKinds.syllabus_review.priority(),
            status: workStatusOpen,
            previousId: Option.none(),
            questionId: Option.none(),
          })

          yield* workItemRepository.save([
            WorkItemEvent.TargetAdded({
              itemId: id,
              target: { type: workTargetSyllabusEdition, targetId: editionId },
            }),
          ])
        }),
        finish: Effect.fn('EditorialWork.SyllabusReviewWork.finish')(
          function* (actorId, editionId) {
            for (const id of yield* workItemRepository.lockSyllabusReviews(editionId)) {
              const item = yield* workItems.lock(id)

              yield* workItems.apply(
                Option.some(actorId),
                item,
                WorkItemCommand.Settle({ status: workStatusDone, reason: Option.none() }),
              )
            }
          },
          Effect.catchTags({
            WorkItemNotFound: cause =>
              Effect.fail(new InfrastructureError({ service: 'SyllabusReviewWork', cause })),
            WorkChangeRefused: cause =>
              Effect.fail(new InfrastructureError({ service: 'SyllabusReviewWork', cause })),
          }),
        ),
      })
    }),
  )
}
