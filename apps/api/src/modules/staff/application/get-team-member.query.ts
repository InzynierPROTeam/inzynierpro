import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { requireTeamMember } from './require-team-member.service.js'
import { requirePermission } from './staff-access.policy.js'

export const getTeamMember = Effect.fn('Staff.getTeamMember')(function* (
  actorId: UserId,
  userId: UserId,
) {
  yield* requirePermission(actorId, teamManagePermission)

  return yield* requireTeamMember(userId)
})
