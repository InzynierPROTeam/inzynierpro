import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { changeContent } from '~api/modules/learning-content/application/content-editing.transaction.js'
import { OralDraftService } from '~api/modules/learning-content/application/oral-draft.service.js'
import type { OralDraftRef } from '~api/modules/learning-content/domain/oral-draft.model.js'
import { WorkDraftService } from '~api/modules/work-items/application/work-draft.service.js'

export const publishOralDraft = Effect.fn('WorkDrafts.publishOralDraft')(
  (userId: UserId, target: OralDraftRef, changeKind: Option.Option<RevisionChangeKind>) =>
    changeContent(
      userId,
      contentPublishPermission,
      publishOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralDraftService = yield* OralDraftService
        yield* oralDraftService.publish(target, changeKind)

        const workDraftService = yield* WorkDraftService

        return yield* workDraftService.resolve(userId, target.revisionId)
      }),
    ),
)
