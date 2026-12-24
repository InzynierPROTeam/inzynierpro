import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  manualQuestionOrigin,
  recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { createWrittenQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  WrittenQuestionDrafts,
  type NewWrittenQuestionDraft,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { WorkDraftService } from '~backend/modules/work-items/application/WorkDraftService.js'
import type { RecallSource } from '~backend/modules/work-items/domain/WorkDraftModel.js'

export const createWrittenQuestion = Effect.fn('WorkDrafts.createWrittenQuestion')(function* (
  userId: UserId,
  question: NewWrittenQuestionDraft,
  recall: Option.Option<RecallSource>,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges

  return yield* transaction.run(
    staffChanges.perform(
      userId,
      contentEditPermission,
      Effect.gen(function* () {
        if (Option.isSome(recall)) {
          yield* StaffAccess.use(staffAccess =>
            staffAccess.require(userId, workItemsHandlePermission),
          )
        }

        const writtenQuestionDrafts = yield* WrittenQuestionDrafts

        const draft = yield* writtenQuestionDrafts.create(
          userId,
          question,
          Option.isSome(recall) ? recalledQuestionOrigin : manualQuestionOrigin,
        )

        if (Option.isSome(recall)) {
          const workDraftService = yield* WorkDraftService
          yield* workDraftService.linkCandidate(
            userId,
            recall.value,
            writtenQuestionRevision,
            draft.questionId,
          )
        }

        return draft
      }),
      draft => ({ operation: createWrittenQuestionOperation, resourceId: draft.questionId }),
    ),
  )
})
