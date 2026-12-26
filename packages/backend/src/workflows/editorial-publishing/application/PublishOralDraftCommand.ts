import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { publishOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { WorkItems } from '~backend/modules/editorial-work/public.js'
import { OralQuestionDrafts, type OralDraftRef } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly target: OralDraftRef
  readonly changeKind: Option.Option<RevisionChangeKind>
}

export const execute = Effect.fn('EditorialPublishing.PublishOralDraftCommand.execute')(function* ({
  actorId,
  target,
  changeKind,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const oralQuestionDrafts = yield* OralQuestionDrafts

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      contentPublishPermission,
      Effect.gen(function* () {
        yield* oralQuestionDrafts.publish(target, changeKind)

        return yield* workItems.publishFix(actorId, target.revisionId)
      }),
      () => ({ operation: publishOralDraftOperation, resourceId: target.questionId }),
    ),
  )
})
