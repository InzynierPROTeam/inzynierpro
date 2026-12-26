import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { openWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option, DateTime } from 'effect'
import { WorkItemCommand, WorkItems } from '~backend/modules/editorial-work/public.js'
import { WrittenQuestionDrafts } from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: WrittenQuestionId
  readonly itemId: Option.Option<WorkItemId>
}

export const execute = Effect.fn('EditorialPublishing.OpenWrittenDraftCommand.execute')(function* ({
  actorId,
  questionId,
  itemId,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const staffAccess = yield* StaffAccess
  const writtenQuestionDrafts = yield* WrittenQuestionDrafts

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      contentEditPermission,
      Effect.gen(function* () {
        if (Option.isSome(itemId)) {
          yield* staffAccess.require(actorId, workItemsHandlePermission)
        }

        const draft = yield* writtenQuestionDrafts.open(actorId, questionId)

        if (Option.isSome(itemId)) {
          const item = yield* workItems.lock(itemId.value)
          const { questionId: target, revisionId } = draft

          yield* workItems.apply(
            Option.some(actorId),
            item,
            WorkItemCommand.LinkFix({
              type: writtenQuestionRevision,
              questionId: target,
              revisionId,
              at: yield* DateTime.now,
            }),
          )
        }

        return draft
      }),
      () => ({ operation: openWrittenDraftOperation, resourceId: questionId }),
    ),
  )
})
