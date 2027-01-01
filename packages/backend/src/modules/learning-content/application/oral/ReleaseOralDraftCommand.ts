import { contentEditPermission, contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { releaseOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { StaleDraft } from '../../domain/LearningContentErrors.js'
import type { OralDraftRef } from '../../domain/QuestionDraft.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { DraftReviewRepository } from '../ports/DraftReviewRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: OralDraftRef
  readonly reason: string
}

export const execute = Effect.fn('LearningContent.ReleaseOralDraftCommand.execute')(function* ({
  actorId,
  target,
  reason,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const staffAccess = yield* StaffAccess
  const draftReviewRepository = yield* DraftReviewRepository

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      contentEditPermission,
      Effect.gen(function* () {
        yield* lockOralQuestion(target.questionId)

        const released = yield* draftReviewRepository.release({
          ...target,
          kind: oralQuestionRevision,
          reason,
          at: yield* DateTime.now,
        })

        if (Option.isNone(released)) {
          return yield* new StaleDraft()
        }

        if (!released.value.failedReview) {
          yield* staffAccess.require(actorId, contentVerifyPermission)
        }
      }),
      () => ({ operation: releaseOralDraftOperation, resourceId: target.questionId }),
    ),
  )
})
