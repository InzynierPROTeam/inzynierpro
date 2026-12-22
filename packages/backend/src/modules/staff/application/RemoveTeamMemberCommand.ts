import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { removeTeamMemberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { TeamAccessService } from './ReplaceTeamMemberAccessService.js'
import { requirePermission } from './StaffAccessPolicy.js'
import { StaffActivityService } from './StaffActivityService.js'
import { StaffRepository } from './StaffRepository.js'

export const removeTeamMember = Effect.fn('Staff.removeTeamMember')(function* (
  actorId: UserId,
  userId: UserId,
) {
  const transaction = yield* Transaction
  const staffRepository = yield* StaffRepository
  const staffActivityService = yield* StaffActivityService

  yield* transaction.run(
    Effect.gen(function* () {
      const teamAccessService = yield* TeamAccessService

      yield* staffRepository.lockStaffManagement
      yield* requirePermission(actorId, teamManagePermission)
      yield* teamAccessService.replaceTeamMemberAccess(actorId, userId, noTeamAccess)
      yield* staffActivityService.record({
        actorId,
        operation: removeTeamMemberOperation,
        targetId: userId,
      })
    }),
  )
})
