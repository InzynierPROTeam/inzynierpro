import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { WorkItems } from '~backend/modules/editorial-work/public.js'
import {
  WrittenQuestionDrafts,
  type WrittenDraftRef,
} from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'

export const publishWrittenDraft = Effect.fn('WorkDrafts.publishWrittenDraft')(function* (
  userId: UserId,
  target: WrittenDraftRef,
  changeKind: Option.Option<RevisionChangeKind>,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges

  return yield* transaction.run(
    staffChanges.perform(
      userId,
      contentPublishPermission,
      Effect.gen(function* () {
        const writtenQuestionDrafts = yield* WrittenQuestionDrafts
        yield* writtenQuestionDrafts.publish(target, changeKind)

        const workItems = yield* WorkItems

        return yield* workItems.publishFix(userId, target.revisionId)
      }),
      () => ({ operation: publishWrittenDraftOperation, resourceId: target.questionId }),
    ),
  )
})
