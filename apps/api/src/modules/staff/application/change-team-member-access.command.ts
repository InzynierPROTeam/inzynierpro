import { type UserAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { changeTeamMemberAccessOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { replaceTeamMemberAccess } from './replace-team-member-access.service.js'
import { requireTeamMember } from './require-team-member.service.js'
import { requirePermission } from './staff-access.policy.js'
import { recordStaffActivity } from './staff-activity.service.js'
import { StaffRepository } from './staff.repository.js'

export const changeTeamMemberAccess = Effect.fn('Staff.changeTeamMemberAccess')(function* (
  actorId: UserId,
  userId: UserId,
  access: UserAccess,
) {
  const transaction = yield* Transaction
  const staffRepository = yield* StaffRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffRepository.lockStaffManagement
      yield* requirePermission(actorId, teamManagePermission)
      yield* replaceTeamMemberAccess(actorId, userId, access)
      yield* recordStaffActivity({
        actorId,
        operation: changeTeamMemberAccessOperation,
        targetId: userId,
      })

      return yield* requireTeamMember(userId)
    }),
  )
})
