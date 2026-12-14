import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { changeContent } from '~api/modules/learning-content/application/content-editing.transaction.js'
import { WrittenDraftService } from '~api/modules/learning-content/application/written-draft.service.js'
import type { WrittenDraftRef } from '~api/modules/learning-content/domain/written-draft.model.js'
import { WorkDraftService } from '~api/modules/work-items/application/work-draft.service.js'

export const publishWrittenDraft = Effect.fn('WorkDrafts.publishWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef, changeKind: Option.Option<RevisionChangeKind>) =>
    changeContent(
      userId,
      contentPublishPermission,
      publishWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenDraftService = yield* WrittenDraftService
        yield* writtenDraftService.publish(target, changeKind)

        const workDraftService = yield* WorkDraftService

        return yield* workDraftService.resolve(userId, target.revisionId)
      }),
    ),
)
