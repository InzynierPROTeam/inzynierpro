import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { EditorialChangeService } from '~api/modules/learning-content/application/editorial-change.service.js'
import { OralDraftService } from '~api/modules/learning-content/application/oral-draft.service.js'
import type { OralDraftRef } from '~api/modules/learning-content/domain/oral-draft.model.js'
import { WorkDraftService } from '~api/modules/work-items/application/work-draft.service.js'

export const publishOralDraft = Effect.fn('WorkDrafts.publishOralDraft')(function* (
  userId: UserId,
  target: OralDraftRef,
  changeKind: Option.Option<RevisionChangeKind>,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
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
})
