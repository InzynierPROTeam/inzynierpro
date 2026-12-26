import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Array as Arr, Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { QuestionAnnotation } from '../../domain/PersonalQuestion.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'

export class WrittenQuestionAnnotations extends Context.Service<
  WrittenQuestionAnnotations,
  {
    readonly of: (
      userId: UserId,
      questionIds: ReadonlyArray<WrittenQuestionId>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, QuestionAnnotation>, InfrastructureError>
  }
>()('backend/written-study/WrittenQuestionAnnotations') {
  static readonly layer = Layer.effect(
    WrittenQuestionAnnotations,
    Effect.gen(function* () {
      const personalQuestionReader = yield* PersonalQuestionReader

      return WrittenQuestionAnnotations.of({
        of: Effect.fn('WrittenStudy.WrittenQuestionAnnotations.of')(
          function* (userId, questionIds) {
            return Arr.isReadonlyArrayNonEmpty(questionIds)
              ? yield* personalQuestionReader.annotations(userId, questionIds)
              : new Map<WrittenQuestionId, QuestionAnnotation>()
          },
        ),
      })
    }),
  )
}
