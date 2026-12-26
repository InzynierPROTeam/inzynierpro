import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { withdrawWrittenRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { lockWrittenQuestion } from '../EditedQuestions.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: WrittenQuestionId
  readonly revisionId: QuestionRevisionId
  readonly reason: string
}

export const execute = Effect.fn('LearningContent.WithdrawWrittenRevisionCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const writtenQuestionRepository = yield* WrittenQuestionRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentPublishPermission,
        Effect.gen(function* () {
          const withdrawal = { revisionId: input.revisionId, reason: input.reason }
          const question = yield* lockWrittenQuestion(input.questionId)
          yield* QuestionLifecycleDecider.decide(
            question,
            QuestionLifecycleCommand.WithdrawPublishedRevision({
              ...withdrawal,
              revision: yield* writtenQuestionRepository.revisionPublication(
                input.questionId,
                input.revisionId,
              ),
            }),
          )
          yield* writtenQuestionRepository.withdrawRevision(withdrawal)
        }),
        () => ({ operation: withdrawWrittenRevisionOperation, resourceId: input.questionId }),
      ),
    )
  },
)
