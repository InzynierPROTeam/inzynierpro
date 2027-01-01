import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { CandidateConversions } from '~backend/modules/editorial-work/public.js'
import {
  WrittenQuestionDrafts,
  type WrittenDraftRef,
} from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly target: WrittenDraftRef
}

export const execute = Effect.fn('EditorialPublishing.DiscardWrittenDraftCommand.execute')(
  function* ({ actorId, target }: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const writtenQuestionDrafts = yield* WrittenQuestionDrafts
    const candidateConversions = yield* CandidateConversions

    return yield* transaction.run(
      staffChanges.perform(
        actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const discarded = yield* writtenQuestionDrafts.discard(target)

          yield* candidateConversions.revert(
            actorId,
            discarded.questionRemoved
              ? [target.revisionId, target.questionId]
              : [target.revisionId],
          )

          return discarded
        }),
        () => ({ operation: discardWrittenDraftOperation, resourceId: target.questionId }),
      ),
    )
  },
)
