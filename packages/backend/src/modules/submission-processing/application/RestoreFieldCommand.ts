import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { restoreFieldOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  WorkChangeRefused,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionRedactions } from '~backend/modules/submissions/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly redactionId: Uuid
}

export const execute = Effect.fn('RestoreFieldCommand.execute')(function* ({
  actorId,
  itemId,
  redactionId,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const submissionRedactions = yield* SubmissionRedactions

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      workItems.lock(itemId).pipe(
        Effect.flatMap(item =>
          Effect.gen(function* () {
            const restored = yield* submissionRedactions.restore(item.id, redactionId)

            if (Option.isNone(restored)) {
              return yield* new WorkChangeRefused({ reason: 'nothing_to_restore' })
            }

            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.RecordRestoration({ ...restored.value, redactionId }),
            )
          }),
        ),
      ),
      () => ({ operation: restoreFieldOperation, resourceId: itemId }),
    ),
  )
}, InfrastructureError.wrap('RestoreFieldCommand'))
