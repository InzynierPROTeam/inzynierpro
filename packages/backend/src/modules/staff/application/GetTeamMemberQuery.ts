import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { TeamMemberService } from './require-team-member.service.js'
import { requirePermission } from './staff-access.policy.js'

export const getTeamMember = Effect.fn('Staff.getTeamMember')(function* (
  actorId: UserId,
  userId: UserId,
) {
  const teamMemberService = yield* TeamMemberService

  yield* requirePermission(actorId, teamManagePermission)

  return yield* teamMemberService.requireTeamMember(userId)
})
