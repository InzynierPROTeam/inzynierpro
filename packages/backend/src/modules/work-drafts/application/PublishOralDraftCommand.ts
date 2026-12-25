import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { OralQuestionDrafts, type OralDraftRef } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { WorkDraftService } from '~backend/modules/work-items/application/WorkDraftService.js'

export const publishOralDraft = Effect.fn('WorkDrafts.publishOralDraft')(function* (
  userId: UserId,
  target: OralDraftRef,
  changeKind: Option.Option<RevisionChangeKind>,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges

  return yield* transaction.run(
    staffChanges.perform(
      userId,
      contentPublishPermission,
      Effect.gen(function* () {
        const oralQuestionDrafts = yield* OralQuestionDrafts
        yield* oralQuestionDrafts.publish(target, changeKind)

        const workDraftService = yield* WorkDraftService

        return yield* workDraftService.resolve(userId, target.revisionId)
      }),
      () => ({ operation: publishOralDraftOperation, resourceId: target.questionId }),
    ),
  )
})
