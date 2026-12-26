import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { chamberRemovedStructureChange } from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  OralQuestionId,
  OralRegionalLinkId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { removeOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { lockOralQuestion } from '../EditedQuestions.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly linkId: OralRegionalLinkId
}

export const execute = Effect.fn('LearningContent.RemoveOralRegionalLinkCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const oralQuestionStructureRepository = yield* OralQuestionStructureRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          yield* lockOralQuestion(input.questionId)

          const chamber = yield* oralQuestionStructureRepository.removeRegionalLink(
            input.questionId,
            input.linkId,
          )

          if (Option.isSome(chamber)) {
            yield* oralQuestionStructureRepository.addStructureChange({
              questionId: input.questionId,
              actorId: input.actorId,
              changedAt: yield* DateTime.now,
              kind: chamberRemovedStructureChange,
              label: chamber.value,
            })
          }
        }),
        () => ({ operation: removeOralRegionalLinkOperation, resourceId: input.questionId }),
      ),
    )
  },
)
