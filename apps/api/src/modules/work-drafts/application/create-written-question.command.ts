import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  manualQuestionOrigin,
  recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { createWrittenQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { changeContent } from '~api/modules/learning-content/application/content-editing.transaction.js'
import { WrittenDraftService } from '~api/modules/learning-content/application/written-draft.service.js'
import type { NewWrittenQuestionDraft } from '~api/modules/learning-content/domain/written-draft.model.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { WorkDraftService } from '~api/modules/work-items/application/work-draft.service.js'
import type { RecallSource } from '~api/modules/work-items/domain/work-draft.model.js'

export const createWrittenQuestion = Effect.fn('WorkDrafts.createWrittenQuestion')(
  (userId: UserId, question: NewWrittenQuestionDraft, recall: Option.Option<RecallSource>) =>
    changeContent(
      userId,
      contentEditPermission,
      createWrittenQuestionOperation,
      draft => draft.questionId,
      Effect.gen(function* () {
        if (Option.isSome(recall)) {
          yield* requirePermission(userId, workItemsHandlePermission)
        }

        const writtenDraftService = yield* WrittenDraftService

        const draft = yield* writtenDraftService.create(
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
    ),
)
