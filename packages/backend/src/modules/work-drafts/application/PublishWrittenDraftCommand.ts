import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditorialChangeService } from '~backend/modules/learning-content/application/EditorialChangeService.js'
import { WrittenDraftService } from '~backend/modules/learning-content/application/WrittenDraftService.js'
import type { WrittenDraftRef } from '~backend/modules/learning-content/domain/WrittenDraftModel.js'
import { WorkDraftService } from '~backend/modules/work-items/application/WorkDraftService.js'

export const publishWrittenDraft = Effect.fn('WorkDrafts.publishWrittenDraft')(function* (
  userId: UserId,
  target: WrittenDraftRef,
  changeKind: Option.Option<RevisionChangeKind>,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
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
})
