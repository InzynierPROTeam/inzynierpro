import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  workKindEditionReview,
  workSourceEliBuild,
  workStatusDismissed,
  workStatusDone,
  workStatusOpen,
  workTargetDocumentEdition,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { historyOfBuild } from '../../domain/WorkItemHistory.js'
import { workKinds } from '../../domain/WorkItemKinds.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'

export class EditionReviewWork extends Context.Service<
  EditionReviewWork,
  {
    readonly register: (
      editionId: DocumentEditionId,
      buildId: EliBuildId,
      isPublished: boolean,
    ) => Effect.Effect<void, InfrastructureError>
    readonly finish: (
      actorId: UserId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly dismiss: (
      actorId: UserId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/EditionReviewWork') {
  static readonly layer = Layer.effect(
    EditionReviewWork,
    Effect.gen(function* () {
      const workItemRepository = yield* WorkItemRepository
      const workItems = yield* WorkItems

      const settle = Effect.fnUntraced(
        function* (actorId: UserId, editionId: DocumentEditionId, status: 'done' | 'dismissed') {
          const ids = yield* workItemRepository.lockEditionReviews(editionId)

          for (const id of ids) {
            const item = yield* workItems.lock(id)

            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.Settle({ status, reason: Option.none() }),
            )
          }
        },
        Effect.catchTags({
          WorkItemNotFound: cause =>
            Effect.fail(new InfrastructureError({ service: 'EditionReviewWork', cause })),
          WorkChangeRefused: cause =>
            Effect.fail(new InfrastructureError({ service: 'EditionReviewWork', cause })),
        }),
      )

      return EditionReviewWork.of({
        register: Effect.fn('EditorialWork.EditionReviewWork.register')(
          function* (editionId, buildId, isPublished) {
            if (yield* workItemRepository.hasBuildReview(buildId)) {
              return
            }

            const id = yield* workItemRepository.create({
              kind: workKindEditionReview,
              title: Option.none(),
              description: '',
              priority: workKinds.edition_review.priority(),
              status: isPublished ? workStatusDone : workStatusOpen,
              previousId: Option.none(),
              questionId: Option.none(),
            })

            yield* workItemRepository.save([
              WorkItemEvent.TargetAdded({
                itemId: id,
                target: { type: workTargetDocumentEdition, targetId: editionId },
              }),
            ])
            yield* workItemRepository.addBuildSource(id, buildId)
            yield* workItemRepository.addHistoryEvents(Option.none(), [
              historyOfBuild(id, workSourceEliBuild, buildId),
            ])
          },
        ),
        finish: Effect.fn('EditorialWork.EditionReviewWork.finish')(function* (actorId, editionId) {
          yield* settle(actorId, editionId, workStatusDone)
        }),
        dismiss: Effect.fn('EditorialWork.EditionReviewWork.dismiss')(
          function* (actorId, editionId) {
            yield* settle(actorId, editionId, workStatusDismissed)
          },
        ),
      })
    }),
  )
}
