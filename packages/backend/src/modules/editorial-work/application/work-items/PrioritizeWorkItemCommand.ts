import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { prioritizeWorkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId, WorkPriority } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { WorkItems } from '../WorkItems.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly priority: WorkPriority
}

export const execute = Effect.fn('EditorialWork.PrioritizeWorkItemCommand.execute')(function* ({
  actorId,
  itemId,
  priority,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      Effect.gen(function* () {
        const item = yield* workItems.lock(itemId)

        yield* workItems.apply(Option.some(actorId), item, WorkItemCommand.Prioritize({ priority }))
      }),
      () => ({ operation: prioritizeWorkOperation, resourceId: itemId }),
    ),
  )
}, InfrastructureError.wrap('PrioritizeWorkItemCommand'))
