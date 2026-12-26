import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralRevisionId,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { withdrawOralRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly revisionId: OralRevisionId
  readonly reason: string
}

export const execute = Effect.fn('LearningContent.WithdrawOralRevisionCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralQuestionRepository = yield* OralQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentPublishPermission,
      Effect.gen(function* () {
        const withdrawal = { revisionId: input.revisionId, reason: input.reason }
        const question = yield* lockOralQuestion(input.questionId)
        yield* QuestionLifecycleDecider.decide(
          question,
          QuestionLifecycleCommand.WithdrawPublishedRevision({
            revisionId: input.revisionId,
            reason: input.reason,
            revision: yield* oralQuestionRepository.revisionPublication(
              input.questionId,
              input.revisionId,
            ),
          }),
        )
        yield* oralQuestionRepository.withdrawRevision(withdrawal)
      }),
      () => ({ operation: withdrawOralRevisionOperation, resourceId: input.questionId }),
    ),
  )
})
