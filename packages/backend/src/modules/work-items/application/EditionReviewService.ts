import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  workEventAttached,
  workEventStatus,
  workKindEditionReview,
  workSourceEliBuild,
  workStatusDone,
  workStatusInProgress,
  workStatusOpen,
  workTargetDocumentEdition,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { workKinds } from '../domain/WorkItemRules.js'
import { WorkRepository } from './WorkRepository.js'

export class EditionReviewService extends Context.Service<
  EditionReviewService,
  {
    readonly recoverBuild: Effect.Effect<boolean, InfrastructureError>
    readonly registerBuild: (
      editionId: DocumentEditionId,
      buildId: EliBuildId,
      published: boolean,
    ) => Effect.Effect<void, InfrastructureError>
    readonly finishReviews: (
      actor: UserId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/work-items/EditionReviewService') {
  static readonly layer = Layer.effect(
    EditionReviewService,
    Effect.gen(function* () {
      const workRepository = yield* WorkRepository

      const registerBuild = Effect.fn('EditionReviewService.registerBuild')(function* (
        editionId: DocumentEditionId,
        buildId: EliBuildId,
        published: boolean,
      ) {
        const status = published ? workStatusDone : workStatusOpen

        const id = yield* workRepository.createReview({
          kind: workKindEditionReview,
          priority: workKinds[workKindEditionReview].priority(),
          status,
        })

        yield* workRepository.addReviewTarget(id, workTargetDocumentEdition, editionId)
        yield* workRepository.addReviewSource(id, workSourceEliBuild, buildId)
        yield* workRepository.record(Option.none(), id, {
          kind: workEventAttached,
          value: workSourceEliBuild,
          sourceId: buildId,
        })
      })

      return EditionReviewService.of({
        registerBuild,
        recoverBuild: Effect.gen(function* () {
          const build = yield* workRepository.lockUnreviewedBuild(workSourceEliBuild)

          if (Option.isNone(build)) {
            return false
          }

          const { buildId, editionId, published } = build.value

          if (!(yield* workRepository.hasBuildReview(workSourceEliBuild, buildId))) {
            yield* registerBuild(editionId, buildId, published)
          }

          return true
        }).pipe(Effect.withSpan('EditionReviewService.recoverBuild')),
        finishReviews: Effect.fn('EditionReviewService.finishReviews')(
          function* (actor, editionId) {
            const ids = yield* workRepository.lockEditionReviews(
              editionId,
              workKindEditionReview,
              workTargetDocumentEdition,
              [workStatusOpen, workStatusInProgress],
            )

            for (const id of ids) {
              yield* workRepository.transition(id, workStatusDone)
              yield* workRepository.record(Option.some(actor), id, {
                kind: workEventStatus,
                value: workStatusDone,
              })
            }
          },
        ),
      })
    }),
  )
}
