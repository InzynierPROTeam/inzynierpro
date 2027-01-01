import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { verifyWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ContentValidityPolicy from '../../domain/ContentValidityPolicy.js'
import { adminDraftReview } from '../../domain/DraftReview.js'
import {
  CompatibilityCheckPending,
  DraftNeedsReview,
  DraftVerificationMismatch,
} from '../../domain/LearningContentErrors.js'
import type { DraftVerification, WrittenDraftRef } from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { lockWrittenQuestion } from '../EditedQuestions.js'
import { ContentProposalRepository } from '../ports/ContentProposalRepository.js'
import { DraftReviewRepository } from '../ports/DraftReviewRepository.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: WrittenDraftRef
  readonly verification: DraftVerification
}

export const execute = Effect.fn('LearningContent.VerifyWrittenDraftCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const contentProposalRepository = yield* ContentProposalRepository
  const staffChanges = yield* StaffChanges
  const writtenQuestionRepository = yield* WrittenQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentVerifyPermission,
      Effect.gen(function* () {
        const question = yield* lockWrittenQuestion(input.target.questionId)
        const { revisionId } = input.target

        const [verified] = yield* QuestionLifecycleDecider.decide(
          question,
          QuestionLifecycleCommand.VerifyDraft({
            ...input.target,
            verification: input.verification,
            essential: yield* writtenQuestionRepository.essentialReferences(revisionId),
            verifierId: input.actorId,
            at: yield* DateTime.now,
          }),
        )

        if (yield* contentProposalRepository.awaitsCompatibilityCheck(revisionId)) {
          return yield* new CompatibilityCheckPending()
        }

        const draftReviewRepository = yield* DraftReviewRepository

        const details = yield* draftReviewRepository.details({
          ...input.target,
          kind: writtenQuestionRevision,
        })

        if (Option.isSome(details.blocker)) {
          return yield* new DraftNeedsReview()
        }

        if (!details.complete) {
          return yield* new DraftVerificationMismatch()
        }

        const content = yield* writtenQuestionRepository.publishableContent(revisionId)

        if (!Option.exists(content, ContentValidityPolicy.isPublishableWrittenContent)) {
          return yield* new DraftVerificationMismatch()
        }

        for (const reference of verified.references) {
          yield* writtenQuestionRepository.recordReferenceVerification(revisionId, reference)
        }

        yield* writtenQuestionRepository.recordVerification(revisionId, {
          ...verified,
          review: adminDraftReview,
        })
      }),
      () => ({ operation: verifyWrittenDraftOperation, resourceId: input.target.questionId }),
    ),
  )
})
