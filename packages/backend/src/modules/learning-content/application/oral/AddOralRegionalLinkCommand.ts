import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { chamberAddedStructureChange } from '@inzpro/domain/modules/learning-content/oral-question'
import { addOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { InvalidOralStructure } from '../../domain/LearningContentErrors.js'
import type { NewOralRegionalLink } from '../../domain/QuestionDraft.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'

type Input = {
  readonly actorId: UserId
  readonly link: NewOralRegionalLink
}

export const execute = Effect.fn('LearningContent.AddOralRegionalLinkCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralQuestionStructureRepository = yield* OralQuestionStructureRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        yield* lockOralQuestion(input.link.questionId)
        const context = yield* oralQuestionStructureRepository.regionalLinkContext(input.link)

        if (Option.isNone(context) || !context.value.validSource || context.value.alreadyLinked) {
          return yield* new InvalidOralStructure()
        }

        yield* oralQuestionStructureRepository.addRegionalLink(input.link)
        yield* oralQuestionStructureRepository.addStructureChange({
          questionId: input.link.questionId,
          actorId: input.actorId,
          changedAt: yield* DateTime.now,
          kind: chamberAddedStructureChange,
          label: context.value.chamberName,
        })
      }),
      () => ({ operation: addOralRegionalLinkOperation, resourceId: input.link.questionId }),
    ),
  )
})
