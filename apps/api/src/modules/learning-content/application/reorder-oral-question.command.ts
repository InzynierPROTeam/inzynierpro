import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  MoveDirection,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { reorderOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffRepository } from '~api/modules/staff/application/staff.repository.js'

import { InvalidOralStructure, UnknownOralQuestion } from '../domain/oral-draft.errors.js'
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
        const staffRepository = yield* StaffRepository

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

        const moved = yield* oralDraftRepository.moveQuestion(
          question,
          neighbor.value.position,
          direction,
        )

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
            yield* staffRepository.recordActivity({
              actorId: userId,
              operation: reorderOralQuestionOperation,
              resourceId: id,
            })
          }
        }
      }),
    ),
)
