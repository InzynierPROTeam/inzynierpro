import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { mergeWorkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import {
  transferOutcomes,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionOutcomes, SubmissionRedactions } from '~backend/modules/submissions/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as SubmissionReferencePolicy from '../domain/SubmissionReferencePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly targetId: WorkItemId
}

export const execute = Effect.fn('SubmissionProcessing.MergeWorkCommand.execute')(function* ({
  actorId,
  itemId,
  targetId,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const submissionOutcomes = yield* SubmissionOutcomes
  const submissionRedactions = yield* SubmissionRedactions

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      workItems.lock(itemId).pipe(
        Effect.flatMap(item =>
          Effect.gen(function* () {
            const to = yield* workItems.lock(targetId)

            yield* workItems.apply(Option.some(actorId), item, WorkItemCommand.Merge({ to }))
            yield* submissionOutcomes.apply(
              transferOutcomes(item.sources, to).map(SubmissionReferencePolicy.toSubmissionOutcome),
            )
            yield* submissionRedactions.move(item.id, to.id, Option.none())
          }),
        ),
      ),
      () => ({ operation: mergeWorkOperation, resourceId: itemId }),
    ),
  )
})
