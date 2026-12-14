import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  manualQuestionOrigin,
  recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { createOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { changeContent } from '~api/modules/learning-content/application/content-editing.transaction.js'
import { OralDraftService } from '~api/modules/learning-content/application/oral-draft.service.js'
import type { NewOralQuestionDraft } from '~api/modules/learning-content/domain/oral-draft.model.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { WorkDraftService } from '~api/modules/work-items/application/work-draft.service.js'
import type { RecallSource } from '~api/modules/work-items/domain/work-draft.model.js'

export const createOralQuestionDraft = Effect.fn('WorkDrafts.createOralQuestionDraft')(
  (userId: UserId, question: NewOralQuestionDraft, recall: Option.Option<RecallSource>) =>
    changeContent(
      userId,
      contentEditPermission,
      createOralQuestionOperation,
      draft => draft.questionId,
      Effect.gen(function* () {
        if (Option.isSome(recall)) {
          yield* requirePermission(userId, workItemsHandlePermission)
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
