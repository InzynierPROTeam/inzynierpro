import type { Email } from '@inzpro/domain/common/email'
import { type UserAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import { isAdmin, isTeamRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { addTeamMemberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { StaffAccountMissing, TeamMemberPresent } from '../domain/errors.js'
import { AccessActor } from '../domain/staff.model.js'
import { requireTeamMember } from './require-team-member.service.js'
import { saveStaffAccess } from './save-staff-access.service.js'
import { requireAdmin, requirePermission } from './staff-access.policy.js'
import { recordStaffActivity } from './staff-activity.service.js'
import { StaffReader } from './staff.reader.js'
import { StaffRepository } from './staff.repository.js'

export const addTeamMember = Effect.fn('Staff.addTeamMember')(function* (
  actorId: UserId,
  email: Email,
  access: UserAccess,
) {
  const transaction = yield* Transaction
  const staffReader = yield* StaffReader
  const staffRepository = yield* StaffRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffRepository.lockStaffManagement
      yield* requirePermission(actorId, teamManagePermission)

      const account = yield* staffReader.accountIdByEmail(email)

      if (Option.isNone(account)) {
        return yield* new StaffAccountMissing()
      }

      const current = yield* staffReader.accessOf(account.value)

      if (isTeamRole(current.role)) {
        return yield* new TeamMemberPresent()
      }

      if (isAdmin(access)) {
        yield* requireAdmin(actorId)
      }

      yield* saveStaffAccess(account.value, access, AccessActor.Account({ userId: actorId }))
      yield* recordStaffActivity({
        actorId,
        operation: addTeamMemberOperation,
        targetId: account.value,
      })

      return yield* requireTeamMember(account.value)
    }),
  )
})
