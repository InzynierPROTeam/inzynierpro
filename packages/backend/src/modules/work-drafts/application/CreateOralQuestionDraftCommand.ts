import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  manualQuestionOrigin,
  recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { createOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditorialChangeService } from '~backend/modules/learning-content/application/EditorialChangeService.js'
import { OralDraftService } from '~backend/modules/learning-content/application/OralDraftService.js'
import type { NewOralQuestionDraft } from '~backend/modules/learning-content/domain/OralDraftModel.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { WorkDraftService } from '~backend/modules/work-items/application/WorkDraftService.js'
import type { RecallSource } from '~backend/modules/work-items/domain/WorkDraftModel.js'

export const createOralQuestionDraft = Effect.fn('WorkDrafts.createOralQuestionDraft')(function* (
  userId: UserId,
  question: NewOralQuestionDraft,
  recall: Option.Option<RecallSource>,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      createOralQuestionOperation,
      draft => draft.questionId,
      Effect.gen(function* () {
        if (Option.isSome(recall)) {
          yield* StaffAccess.use(staffAccess =>
            staffAccess.require(userId, workItemsHandlePermission),
          )
        }

        const oralDraftService = yield* OralDraftService

        const draft = yield* oralDraftService.create(
          userId,
          question,
          Option.isSome(recall) ? recalledQuestionOrigin : manualQuestionOrigin,
        )

        if (Option.isSome(recall)) {
          const workDraftService = yield* WorkDraftService
          yield* workDraftService.linkCandidate(
            userId,
            recall.value,
            oralQuestionRevision,
            draft.questionId,
          )
        }

        return draft
      }),
    ),
  )
})
