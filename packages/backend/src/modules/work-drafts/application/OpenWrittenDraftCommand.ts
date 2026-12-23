import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { openWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditorialChangeService } from '~backend/modules/learning-content/application/EditorialChangeService.js'
import { WrittenDraftService } from '~backend/modules/learning-content/application/WrittenDraftService.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { WorkDraftService } from '~backend/modules/work-items/application/WorkDraftService.js'

export const openWrittenDraft = Effect.fn('WorkDrafts.openWrittenDraft')(function* (
  userId: UserId,
  questionId: WrittenQuestionId,
  itemId: Option.Option<WorkItemId>,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      openWrittenDraftOperation,
      () => questionId,
      Effect.gen(function* () {
        if (Option.isSome(itemId)) {
          yield* StaffAccess.use(staffAccess =>
            staffAccess.require(userId, workItemsHandlePermission),
          )
        }

        const writtenDraftService = yield* WrittenDraftService
        const draft = yield* writtenDraftService.open(userId, questionId)

        if (Option.isSome(itemId)) {
          const workDraftService = yield* WorkDraftService
          yield* workDraftService.linkFix(userId, itemId.value, writtenQuestionRevision, draft)
        }

        return draft
      }),
    ),
  )
})
