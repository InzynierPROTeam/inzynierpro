import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { openOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { OralQuestionDrafts } from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { WorkDraftService } from '~backend/modules/work-items/application/WorkDraftService.js'

export const openOralDraft = Effect.fn('WorkDrafts.openOralDraft')(function* (
  userId: UserId,
  questionId: OralQuestionId,
  itemId: Option.Option<WorkItemId>,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges

  return yield* transaction.run(
    staffChanges.perform(
      userId,
      contentEditPermission,
      Effect.gen(function* () {
        if (Option.isSome(itemId)) {
          yield* StaffAccess.use(staffAccess =>
            staffAccess.require(userId, workItemsHandlePermission),
          )
        }

        const oralQuestionDrafts = yield* OralQuestionDrafts
        const draft = yield* oralQuestionDrafts.open(userId, questionId)

        if (Option.isSome(itemId)) {
          const workDraftService = yield* WorkDraftService
          yield* workDraftService.linkFix(userId, itemId.value, oralQuestionRevision, draft)
        }

        return draft
      }),
      () => ({ operation: openOralDraftOperation, resourceId: questionId }),
    ),
  )
})
