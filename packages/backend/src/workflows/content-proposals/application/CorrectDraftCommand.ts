import { contentEditPermission } from '@inzpro/domain/common/permission'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  saveWrittenDraftOperation,
  saveOralDraftOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Decision = Parameters<DraftReviewService['Service']['correct']>

export const execute = Effect.fn('ContentProposals.CorrectDraftCommand.execute')(function* ({
  target,
  content,
}: {
  readonly target: Omit<Decision[0], 'now'>
  readonly content: Decision[1]
}) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const draftReviewService = yield* DraftReviewService
  const now = yield* DateTime.now

  return yield* transaction.run(
    staffChanges.perform(
      target.actorId,
      contentEditPermission,
      draftReviewService.correct({ ...target, now }, content),
      () =>
        target.kind === writtenQuestionRevision
          ? {
              operation: saveWrittenDraftOperation,
              resourceId: WrittenQuestionId.make(target.questionId),
            }
          : {
              operation: saveOralDraftOperation,
              resourceId: OralQuestionId.make(target.questionId),
            },
    ),
  )
})
