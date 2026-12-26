import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { removeTeamMemberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { StaffChanges } from './StaffChanges.js'
import * as TeamAccessReplacement from './TeamAccessReplacement.js'

type Input = {
  readonly actorId: UserId
  readonly userId: UserId
}

export const execute = Effect.fn('Staff.RemoveTeamMemberCommand.execute')(function* ({
  actorId,
  userId,
}: Input) {
  const staffChanges = yield* StaffChanges
  const transaction = yield* Transaction

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      teamManagePermission,
      TeamAccessReplacement.replace({ actorId, userId, access: noTeamAccess }),
      () => ({ operation: removeTeamMemberOperation, targetId: userId }),
    ),
  )
})
