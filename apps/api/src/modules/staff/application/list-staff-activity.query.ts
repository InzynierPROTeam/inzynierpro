import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { requirePermission } from './staff-access.policy.js'
import { type StaffActivityRequest, TeamReader } from './team.reader.js'

export const listStaffActivity = Effect.fn('Staff.listStaffActivity')(function* (
  actorId: UserId,
  request: StaffActivityRequest,
) {
  yield* requirePermission(actorId, teamManagePermission)
  const teamReader = yield* TeamReader

  return yield* teamReader.activity(request)
})
