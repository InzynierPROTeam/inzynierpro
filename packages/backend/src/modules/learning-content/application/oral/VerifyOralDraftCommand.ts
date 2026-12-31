import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { verifyOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { adminDraftReview } from '../../domain/DraftReview.js'
import { CompatibilityCheckPending } from '../../domain/LearningContentErrors.js'
import type { DraftVerification, OralDraftRef } from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { ContentProposalRepository } from '../ports/ContentProposalRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: OralDraftRef
  readonly verification: DraftVerification
}

export const execute = Effect.fn('LearningContent.VerifyOralDraftCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const contentProposalRepository = yield* ContentProposalRepository
  const staffChanges = yield* StaffChanges
  const oralQuestionRepository = yield* OralQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentVerifyPermission,
      Effect.gen(function* () {
        const question = yield* lockOralQuestion(input.target.questionId)
        const { revisionId } = input.target

        const [verified] = yield* QuestionLifecycleDecider.decide(
          question,
          QuestionLifecycleCommand.VerifyDraft({
            ...input.target,
            verification: input.verification,
            essential: yield* oralQuestionRepository.essentialReferences(revisionId),
            verifierId: input.actorId,
            at: yield* DateTime.now,
          }),
        )

        if (yield* contentProposalRepository.awaitsCompatibilityCheck(revisionId)) {
          return yield* new CompatibilityCheckPending()
        }

        for (const reference of verified.references) {
          yield* oralQuestionRepository.recordReferenceVerification(revisionId, reference)
        }

        yield* oralQuestionRepository.recordVerification(revisionId, {
          ...verified,
          review: adminDraftReview,
        })
      }),
      () => ({ operation: verifyOralDraftOperation, resourceId: input.target.questionId }),
    ),
  )
})
