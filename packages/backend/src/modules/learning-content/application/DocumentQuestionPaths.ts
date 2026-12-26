import type { UserId } from '@inzpro/domain/modules/identity/user'
import { addedPathChange } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, DateTime, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WrittenQuestionRepository } from './ports/WrittenQuestionRepository.js'

export class DocumentQuestionPaths extends Context.Service<
  DocumentQuestionPaths,
  {
    readonly assign: (
      actorId: UserId,
      pathId: QualificationPathId,
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning-content/DocumentQuestionPaths') {
  static readonly layer = Layer.effect(
    DocumentQuestionPaths,
    Effect.gen(function* () {
      const writtenQuestionRepository = yield* WrittenQuestionRepository

      return DocumentQuestionPaths.of({
        assign: Effect.fn('LearningContent.DocumentQuestionPaths.assign')(
          function* (actorId, pathId, documentIds) {
            const questionIds = yield* writtenQuestionRepository.assignDocuments(
              pathId,
              documentIds,
            )

            const changedAt = yield* DateTime.now

            for (const questionId of questionIds) {
              yield* writtenQuestionRepository.addPathChanges({
                questionId,
                actorId,
                changedAt,
                changes: [{ pathId, change: addedPathChange }],
              })
            }
          },
        ),
      })
    }),
  )
}
