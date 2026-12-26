import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { assignWorkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { StaffChanges, StaffAccess } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { WorkItems } from '../WorkItems.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly assigneeId: Option.Option<UserId>
}

export const execute = Effect.fn('EditorialWork.AssignWorkItemCommand.execute')(function* ({
  actorId,
  itemId,
  assigneeId,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const staffAccess = yield* StaffAccess

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      Effect.gen(function* () {
        const item = yield* workItems.lock(itemId)

        const canHandle =
          Option.isNone(assigneeId) ||
          hasPermission(yield* staffAccess.accessOf(assigneeId.value), workItemsHandlePermission)

        yield* workItems.apply(
          Option.some(actorId),
          item,
          WorkItemCommand.Assign({ assigneeId, canHandle }),
        )
      }),
      () => ({ operation: assignWorkOperation, resourceId: itemId }),
    ),
  )
}, InfrastructureError.wrap('AssignWorkItemCommand'))
