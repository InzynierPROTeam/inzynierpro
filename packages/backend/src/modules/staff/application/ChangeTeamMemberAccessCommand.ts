import { teamManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { changeTeamMemberAccessOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { StaffChanges } from './StaffChanges.js'
import * as TeamAccessReplacement from './TeamAccessReplacement.js'

type Input = {
  readonly actorId: UserId
  readonly userId: UserId
  readonly access: UserAccess
}

export const execute = Effect.fn('ChangeTeamMemberAccessCommand.execute')(function* (input: Input) {
  const staffChanges = yield* StaffChanges
  const transaction = yield* Transaction

  yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      teamManagePermission,
      TeamAccessReplacement.replace(input),
      () => ({ operation: changeTeamMemberAccessOperation, targetId: input.userId }),
    ),
  )
})
