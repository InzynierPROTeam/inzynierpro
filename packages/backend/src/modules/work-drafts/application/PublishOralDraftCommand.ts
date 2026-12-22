import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditorialChangeService } from '~backend/modules/learning-content/application/EditorialChangeService.js'
import { OralDraftService } from '~backend/modules/learning-content/application/OralDraftService.js'
import type { OralDraftRef } from '~backend/modules/learning-content/domain/OralDraftModel.js'
import { WorkDraftService } from '~backend/modules/work-items/application/WorkDraftService.js'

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
