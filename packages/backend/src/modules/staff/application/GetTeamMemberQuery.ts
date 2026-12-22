import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { TeamMemberService } from './RequireTeamMemberService.js'
import { requirePermission } from './StaffAccessPolicy.js'

export const getTeamMember = Effect.fn('Staff.getTeamMember')(function* (
  actorId: UserId,
  userId: UserId,
) {
  const teamMemberService = yield* TeamMemberService

  yield* requirePermission(actorId, teamManagePermission)

  return yield* teamMemberService.requireTeamMember(userId)
})
