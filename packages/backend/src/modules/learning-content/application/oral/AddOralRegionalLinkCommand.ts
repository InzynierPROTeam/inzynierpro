import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { chamberAddedStructureChange } from '@inzpro/domain/modules/learning-content/oral-question'
import { addOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { StaffChanges } from '~backend/modules/staff/public.js'

import { InvalidOralStructure } from '../../domain/LearningContentErrors.js'
import type { NewOralRegionalLink } from '../../domain/QuestionDraft.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly link: NewOralRegionalLink
}

export const execute = Effect.fn('AddOralRegionalLinkCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralQuestionRepository = yield* OralQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        yield* lockOralQuestion(input.link.questionId)
        const context = yield* oralQuestionRepository.regionalLinkContext(input.link)

        if (Option.isNone(context) || !context.value.validSource || context.value.alreadyLinked) {
          return yield* new InvalidOralStructure()
        }

        yield* oralQuestionRepository.addRegionalLink(input.link)
        yield* oralQuestionRepository.addStructureChange({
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
