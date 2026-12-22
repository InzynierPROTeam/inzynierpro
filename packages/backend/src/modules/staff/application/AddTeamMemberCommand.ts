import type { Email } from '@inzpro/domain/common/email'
import { type UserAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import { isAdmin, isTeamRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { addTeamMemberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StaffAccountMissing, TeamMemberPresent } from '../domain/Errors.js'
import { AccessActor } from '../domain/StaffModel.js'
import { TeamMemberService } from './RequireTeamMemberService.js'
import { StaffAccessService } from './SaveStaffAccessService.js'
import { requireAdmin, requirePermission } from './StaffAccessPolicy.js'
import { StaffActivityService } from './StaffActivityService.js'
import { StaffReader } from './StaffReader.js'
import { StaffRepository } from './StaffRepository.js'

export const addTeamMember = Effect.fn('Staff.addTeamMember')(function* (
  actorId: UserId,
  email: Email,
  access: UserAccess,
) {
  const transaction = yield* Transaction
  const staffReader = yield* StaffReader
  const staffRepository = yield* StaffRepository
  const staffActivityService = yield* StaffActivityService

  return yield* transaction.run(
    Effect.gen(function* () {
      const staffAccessService = yield* StaffAccessService
      const teamMemberService = yield* TeamMemberService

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

      yield* staffAccessService.saveStaffAccess(
        account.value,
        access,
        AccessActor.Account({ userId: actorId }),
      )
      yield* staffActivityService.record({
        actorId,
        operation: addTeamMemberOperation,
        targetId: account.value,
      })

      return yield* teamMemberService
        .requireTeamMember(account.value)
        .pipe(
          Effect.catchTag('TeamMemberMissing', cause =>
            Effect.fail(new InfrastructureError({ service: 'Staff', cause })),
          ),
        )
    }),
  )
})
