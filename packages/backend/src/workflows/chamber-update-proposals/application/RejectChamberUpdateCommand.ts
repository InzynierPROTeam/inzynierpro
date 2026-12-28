import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { rejectChamberUpdateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { type WorkItemId, workStatusDismissed } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { ChamberProposalWork } from '~backend/modules/editorial-work/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

export const execute = Effect.fn('ChamberUpdateProposals.RejectChamberUpdateCommand.execute')(
  function* ({ actorId, itemId }: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const chamberProposalWork = yield* ChamberProposalWork

    return yield* transaction.run(
      staffChanges.perform(
        actorId,
        chambersManagePermission,
        chamberProposalWork.settle(actorId, itemId, workStatusDismissed),
        () => ({ operation: rejectChamberUpdateOperation, resourceId: itemId }),
      ),
    )
  },
)
