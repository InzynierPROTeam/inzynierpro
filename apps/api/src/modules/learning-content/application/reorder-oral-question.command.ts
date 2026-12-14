import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  MoveDirection,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { reorderOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { recordStaffActivity } from '~api/modules/staff/application/staff-activity.service.js'

import { InvalidOralStructure, UnknownOralQuestion } from '../domain/oral-draft.errors.js'
import { oralQuestionMove } from '../domain/oral-question-order.rules.js'
import { changeContent } from './content-editing.service.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { lockOralQuestion } from './oral-editing.service.js'

export const reorderOralQuestion = Effect.fn('LearningContent.reorderOralQuestion')(
  (
    userId: UserId,
    questionId: OralQuestionId,
    neighborId: OralQuestionId,
    direction: MoveDirection,
  ) =>
    changeContent(
      userId,
      contentEditPermission,
      reorderOralQuestionOperation,
      () => questionId,
      Effect.gen(function* () {
        const oralDraftRepository = yield* OralDraftRepository

        if (!(yield* oralDraftRepository.lockQuestionCategory(questionId))) {
          return yield* new UnknownOralQuestion()
        }

        const question = yield* lockOralQuestion(questionId)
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
            yield* recordStaffActivity({
              actorId: userId,
              operation: reorderOralQuestionOperation,
              resourceId: id,
            })
          }
        }
      }),
    ),
)
