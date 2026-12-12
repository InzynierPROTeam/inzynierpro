import { type UserAccess } from '@inzpro/domain/common/permission'
import { isTeamRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { LastAdmin, TeamMemberMissing } from '../domain/errors.js'
import { endsAdministration, touchesAdmin } from '../domain/staff-access.rules.js'
import { AccessActor } from '../domain/staff.model.js'
import { saveStaffAccess } from './save-staff-access.service.js'
import { requireAdmin } from './staff-access.policy.js'
import { StaffReader } from './staff.reader.js'

export const replaceTeamMemberAccess = Effect.fn('Staff.replaceTeamMemberAccess')(function* (
  actorId: UserId,
  userId: UserId,
  access: UserAccess,
) {
  const staffReader = yield* StaffReader
  const current = yield* staffReader.accessOf(userId)

  if (!isTeamRole(current.role)) {
    return yield* new TeamMemberMissing()
  }

  if (touchesAdmin(current, access)) {
    yield* requireAdmin(actorId)
  }

  if (endsAdministration(current, access) && !(yield* staffReader.hasOtherAdmin(userId))) {
    return yield* new LastAdmin()
  }

  yield* saveStaffAccess(userId, access, AccessActor.Account({ userId: actorId }))
})
