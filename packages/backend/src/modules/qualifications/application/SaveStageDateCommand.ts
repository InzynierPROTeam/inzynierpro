import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveStageDateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { StageDateEntry, StageDateScopeKey } from '../domain/ManagedProcess.js'
import { StageDateEditing } from './StageDateEditing.js'

type Input = {
  readonly actorId: UserId
  readonly scope: StageDateScopeKey
  readonly entry: StageDateEntry
}

export const execute = Effect.fn('Qualifications.SaveStageDateCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const stageDateEditing = yield* StageDateEditing

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      chambersManagePermission,
      Effect.gen(function* () {
        const id = yield* stageDateEditing.save(input.scope, input.entry)

        return { id }
      }),
      ({ id }) => ({ operation: saveStageDateOperation, resourceId: id }),
    ),
  )
})
