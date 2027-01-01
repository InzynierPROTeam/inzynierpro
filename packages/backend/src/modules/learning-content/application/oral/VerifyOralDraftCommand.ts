import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { verifyOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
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
import type { DraftVerification, OralDraftRef } from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import * as VerificationPolicy from '../../domain/VerificationPolicy.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { ContentProposalRepository } from '../ports/ContentProposalRepository.js'
import { DraftReviewRepository } from '../ports/DraftReviewRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: OralDraftRef
  readonly noChecksReason?: string | undefined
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

        const draftReviewRepository = yield* DraftReviewRepository

        const details = yield* draftReviewRepository.details({
          ...input.target,
          kind: oralQuestionRevision,
        })

        if (Option.isSome(details.blocker)) {
          return yield* new DraftNeedsReview()
        }

        if (
          !details.complete ||
          details.checks.length > VerificationPolicy.maximumVerifiedChecks ||
          (!details.checks.length && !input.noChecksReason?.trim())
        ) {
          return yield* new DraftVerificationMismatch()
        }

        const content = yield* oralQuestionRepository.publishableContent(revisionId)

        if (!Option.exists(content, ContentValidityPolicy.isPublishableOralContent)) {
          return yield* new DraftVerificationMismatch()
        }

        for (const reference of verified.references) {
          yield* oralQuestionRepository.recordReferenceVerification(revisionId, reference)
        }

        yield* oralQuestionRepository.recordVerification(revisionId, {
          ...verified,
          review: {
            ...adminDraftReview,
            checkRevisionIds: details.checks,
            noChecksReason: details.checks.length
              ? Option.none()
              : Option.fromUndefinedOr(input.noChecksReason),
          },
        })
      }),
      () => ({ operation: verifyOralDraftOperation, resourceId: input.target.questionId }),
    ),
  )
})
