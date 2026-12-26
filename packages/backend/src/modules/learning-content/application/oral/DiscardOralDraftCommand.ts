import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { OralDraftRef } from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: OralDraftRef
}

export const execute = Effect.fn('LearningContent.DiscardOralDraftCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralQuestionRepository = yield* OralQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        const question = yield* lockOralQuestion(input.target.questionId)
        yield* QuestionLifecycleDecider.decide(
          question,
          QuestionLifecycleCommand.DiscardDraft(input.target),
        )

        if (question.published) {
          yield* oralQuestionRepository.discardDraft(input.target.revisionId)
        } else {
          yield* oralQuestionRepository.removeUnpublishedQuestion(input.target.questionId)
        }

        return { questionRemoved: !question.published }
      }),
      () => ({ operation: discardOralDraftOperation, resourceId: input.target.questionId }),
    ),
  )
})
