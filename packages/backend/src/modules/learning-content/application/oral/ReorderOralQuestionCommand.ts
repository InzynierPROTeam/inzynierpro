import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { reorderedStructureChange } from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  MoveDirection,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { reorderOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { InvalidOralStructure } from '../../domain/LearningContentErrors.js'
import * as OralQuestionOrderPolicy from '../../domain/OralQuestionOrderPolicy.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { OralQuestionNotFound } from '../LearningContentApplicationErrors.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly neighborId: OralQuestionId
  readonly direction: MoveDirection
}

export const execute = Effect.fn('LearningContent.ReorderOralQuestionCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralQuestionRepository = yield* OralQuestionRepository
  const oralQuestionStructureRepository = yield* OralQuestionStructureRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        if (!(yield* oralQuestionStructureRepository.lockQuestionCategory(input.questionId))) {
          return yield* new OralQuestionNotFound()
        }

        const question = yield* lockOralQuestion(input.questionId)
        const neighbor = yield* oralQuestionRepository.lockQuestion(input.neighborId)

        if (
          input.questionId === input.neighborId ||
          Option.isNone(neighbor) ||
          neighbor.value.categoryId !== question.categoryId
        ) {
          return yield* new InvalidOralStructure()
        }

        const move = OralQuestionOrderPolicy.oralQuestionMove(
          question.position,
          neighbor.value.position,
          input.direction,
        )

        const moved = Option.isSome(move)
          ? yield* oralQuestionStructureRepository.moveQuestion(question, move.value)
          : []

        const changedAt = yield* DateTime.now

        for (const { id, previousPosition, position } of moved) {
          yield* oralQuestionStructureRepository.addStructureChange({
            questionId: id,
            actorId: input.actorId,
            changedAt,
            kind: reorderedStructureChange,
            previousPosition,
            position,
          })

          if (id !== input.questionId) {
            yield* staffChanges.record({
              actorId: input.actorId,
              operation: reorderOralQuestionOperation,
              resourceId: id,
            })
          }
        }
      }),
      () => ({ operation: reorderOralQuestionOperation, resourceId: input.questionId }),
    ),
  )
})
