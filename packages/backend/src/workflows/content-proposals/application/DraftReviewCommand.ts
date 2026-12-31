import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  verifyWrittenDraftOperation,
  verifyOralDraftOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Decision = Parameters<DraftReviewService['Service']['decide']>

export const execute = Effect.fn('ContentProposals.DraftReviewCommand.execute')(function* ({
  target,
  review,
}: {
  readonly target: Omit<Decision[0], 'now'>
  readonly review: Decision[1]
}) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const draftReviewService = yield* DraftReviewService
  const now = yield* DateTime.now

  yield* transaction.run(
    staffChanges.perform(
      target.actorId,
      contentVerifyPermission,
      draftReviewService.decide({ ...target, now }, review),
      () =>
        target.kind === writtenQuestionRevision
          ? {
              operation: verifyWrittenDraftOperation,
              resourceId: WrittenQuestionId.make(target.questionId),
            }
          : {
              operation: verifyOralDraftOperation,
              resourceId: OralQuestionId.make(target.questionId),
            },
    ),
  )
})
