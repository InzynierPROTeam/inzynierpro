import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { WrittenDraftRef } from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { lockWrittenQuestion } from '../EditedQuestions.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: WrittenDraftRef
}

export const execute = Effect.fn('LearningContent.DiscardWrittenDraftCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const writtenQuestionRepository = yield* WrittenQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        const question = yield* lockWrittenQuestion(input.target.questionId)
        yield* QuestionLifecycleDecider.decide(
          question,
          QuestionLifecycleCommand.DiscardDraft(input.target),
        )

        if (question.published) {
          yield* writtenQuestionRepository.discardDraft(input.target.revisionId)
        } else {
          yield* writtenQuestionRepository.removeUnpublishedQuestion(input.target.questionId)
        }

        return { questionRemoved: !question.published }
      }),
      () => ({ operation: discardWrittenDraftOperation, resourceId: input.target.questionId }),
    ),
  )
})
