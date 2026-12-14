import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { openOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { changeContent } from '~api/modules/learning-content/application/content-editing.transaction.js'
import { OralDraftService } from '~api/modules/learning-content/application/oral-draft.service.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { WorkDraftService } from '~api/modules/work-items/application/work-draft.service.js'

export const openOralDraft = Effect.fn('WorkDrafts.openOralDraft')(
  (userId: UserId, questionId: OralQuestionId, itemId: Option.Option<WorkItemId>) =>
    changeContent(
      userId,
      contentEditPermission,
      openOralDraftOperation,
      () => questionId,
      Effect.gen(function* () {
        if (Option.isSome(itemId)) {
          yield* requirePermission(userId, workItemsHandlePermission)
        }

        const oralDraftService = yield* OralDraftService
        const draft = yield* oralDraftService.open(userId, questionId)

        if (Option.isSome(itemId)) {
          const workDraftService = yield* WorkDraftService
          yield* workDraftService.linkFix(userId, itemId.value, oralQuestionRevision, draft)
        }

        return draft
      }),
    ),
)
