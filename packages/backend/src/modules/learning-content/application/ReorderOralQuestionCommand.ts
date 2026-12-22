import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  MoveDirection,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { reorderOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'

import { InvalidOralStructure, UnknownOralQuestion } from '../domain/OralDraftErrors.js'
import { oralQuestionMove } from '../domain/OralQuestionOrderRules.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { OralDraftRepository } from './OralDraftRepository.js'
import { OralEditingService } from './OralEditingService.js'

export const reorderOralQuestion = Effect.fn('LearningContent.reorderOralQuestion')(function* (
  userId: UserId,
  questionId: OralQuestionId,
  neighborId: OralQuestionId,
  direction: MoveDirection,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      reorderOralQuestionOperation,
      () => questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService

        const oralDraftRepository = yield* OralDraftRepository
        const staffActivityService = yield* StaffActivityService

        if (!(yield* oralDraftRepository.lockQuestionCategory(questionId))) {
          return yield* new UnknownOralQuestion()
        }

        const question = yield* oralEditingService.lockOralQuestion(questionId)
        const neighbor = yield* oralDraftRepository.lockQuestion(neighborId)

        if (
          questionId === neighborId ||
          Option.isNone(neighbor) ||
          neighbor.value.categoryId !== question.categoryId
        ) {
          return yield* new InvalidOralStructure()
        }

        const changedAt = yield* DateTime.now

        const move = oralQuestionMove(question.position, neighbor.value.position, direction)

        const moved = Option.isSome(move)
          ? yield* oralDraftRepository.moveQuestion(question, move.value)
          : []

        for (const { id, previousPosition, position } of moved) {
          yield* oralDraftRepository.recordStructureChange({
            questionId: id,
            actorId: userId,
            changedAt,
            kind: 'reordered',
            previousPosition,
            position,
          })

          if (id !== questionId) {
            yield* staffActivityService.record({
              actorId: userId,
              operation: reorderOralQuestionOperation,
              resourceId: id,
            })
          }
        }
      }),
    ),
  )
})
