import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { openWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { changeContent } from '~api/modules/learning-content/application/content-editing.transaction.js'
import { WrittenDraftService } from '~api/modules/learning-content/application/written-draft.service.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { WorkDraftService } from '~api/modules/work-items/application/work-draft.service.js'

export const openWrittenDraft = Effect.fn('WorkDrafts.openWrittenDraft')(
  (userId: UserId, questionId: WrittenQuestionId, itemId: Option.Option<WorkItemId>) =>
    changeContent(
      userId,
      contentEditPermission,
      openWrittenDraftOperation,
      () => questionId,
      Effect.gen(function* () {
        if (Option.isSome(itemId)) {
          yield* requirePermission(userId, workItemsHandlePermission)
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
