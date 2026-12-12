import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { requirePermission } from './staff-access.policy.js'
import { TeamReader, type TeamPageRequest } from './team.reader.js'

export const listTeam = Effect.fn('Staff.listTeam')(function* (
  actorId: UserId,
  request: TeamPageRequest,
) {
  yield* requirePermission(actorId, teamManagePermission)

  const teamReader = yield* TeamReader

  return yield* teamReader.members(request)
})
