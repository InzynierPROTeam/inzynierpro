import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Array as Arr, Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { QuestionAnnotation } from '../domain/PersonalQuestionModel.js'
import { StudyReader } from './StudyReader.js'

export class WrittenQuestionAnnotations extends Context.Service<
  WrittenQuestionAnnotations,
  {
    readonly of: (
      userId: UserId,
      questionIds: ReadonlyArray<WrittenQuestionId>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, QuestionAnnotation>, InfrastructureError>
  }
>()('api/modules/written-study/WrittenQuestionAnnotations') {
  static readonly layer = Layer.effect(
    WrittenQuestionAnnotations,
    Effect.gen(function* () {
      const studyReader = yield* StudyReader

      return WrittenQuestionAnnotations.of({
        of: Effect.fn('WrittenQuestionAnnotations.of')(function* (userId, questionIds) {
          return Arr.isReadonlyArrayNonEmpty(questionIds)
            ? yield* studyReader.questionAnnotations(userId, questionIds)
            : new Map<WrittenQuestionId, QuestionAnnotation>()
        }),
      })
    }),
  )
}
