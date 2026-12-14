import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { removeTeamMemberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { replaceTeamMemberAccess } from './replace-team-member-access.service.js'
import { requirePermission } from './staff-access.policy.js'
import { recordStaffActivity } from './staff-activity.service.js'
import { StaffRepository } from './staff.repository.js'

export const removeTeamMember = Effect.fn('Staff.removeTeamMember')(function* (
  actorId: UserId,
  userId: UserId,
) {
  const transaction = yield* Transaction
  const staffRepository = yield* StaffRepository

  yield* transaction.run(
    Effect.gen(function* () {
      yield* staffRepository.lockStaffManagement
      yield* requirePermission(actorId, teamManagePermission)
      yield* replaceTeamMemberAccess(actorId, userId, noTeamAccess)
      yield* recordStaffActivity({
        actorId,
        operation: removeTeamMemberOperation,
        targetId: userId,
      })
    }),
  )
})
