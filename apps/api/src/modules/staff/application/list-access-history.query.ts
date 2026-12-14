import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { TeamMemberService } from './require-team-member.service.js'
import { requirePermission } from './staff-access.policy.js'
import { type AccessHistoryPageRequest, TeamReader } from './team.reader.js'

export const listAccessHistory = Effect.fn('Staff.listAccessHistory')(function* (
  actorId: UserId,
  userId: UserId,
  request: AccessHistoryPageRequest,
) {
  const teamMemberService = yield* TeamMemberService

  yield* requirePermission(actorId, teamManagePermission)
  yield* teamMemberService.requireTeamMember(userId)

  const teamReader = yield* TeamReader

  return yield* teamReader.accessHistory(userId, request)
})
