import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { proposeChamberUpdateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { ChamberProposalWork } from '~backend/modules/editorial-work/public.js'
import {
  ChamberRecords,
  type ChamberUpdate,
  ChamberUpdateProposals,
} from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { chamberTargetOf } from '../domain/ChamberTarget.js'

type Input = {
  readonly actorId: UserId
  readonly change: ChamberUpdate
}

export const execute = Effect.fn('ChamberUpdateProposals.ProposeChamberUpdateCommand.execute')(
  function* ({ actorId, change }: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const chamberRecords = yield* ChamberRecords
    const chamberProposalWork = yield* ChamberProposalWork
    const chamberUpdateProposals = yield* ChamberUpdateProposals

    return yield* transaction.run(
      staffChanges.perform(
        actorId,
        chambersManagePermission,
        Effect.gen(function* () {
          const { chamber, current } = yield* chamberRecords.read(change)

          const itemId = yield* chamberProposalWork.open({
            type: chamberTargetOf(chamber.kind),
            id: chamber.id,
            name: chamber.shortName,
          })

          yield* chamberUpdateProposals.record({
            itemId,
            authorId: actorId,
            change,
            before: current,
          })

          return { itemId }
        }),
        ({ itemId }) => ({ operation: proposeChamberUpdateOperation, resourceId: itemId }),
      ),
    )
  },
)
