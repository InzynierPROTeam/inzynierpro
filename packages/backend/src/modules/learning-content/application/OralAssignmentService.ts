import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { OralQuestionAssignment } from '../domain/LearningContentModel.js'
import { LearningContentRepository } from './LearningContentRepository.js'

export class OralAssignmentService extends Context.Service<
  OralAssignmentService,
  {
    readonly assignToLockedPath: (
      pathId: QualificationPathId,
      question: OralQuestionAssignment,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-content/OralAssignmentService') {
  static readonly layer = Layer.effect(
    OralAssignmentService,
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const assignToLockedPath = Effect.fn('OralAssignmentService.assignToLockedPath')(function* (
        pathId: QualificationPathId,
        question: OralQuestionAssignment,
      ) {
        if (!(yield* learningContentRepository.hasOralCategory(pathId, question.categoryId))) {
          const position = yield* learningContentRepository.nextOralCategoryPosition(pathId)
          yield* learningContentRepository.attachOralCategory(pathId, question.categoryId, position)
        }

        yield* learningContentRepository.assignOralQuestion(pathId, question)
      })

      return OralAssignmentService.of({ assignToLockedPath })
    }),
  )
}
