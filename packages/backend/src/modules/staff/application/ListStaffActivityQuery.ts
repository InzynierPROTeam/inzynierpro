import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { requirePermission } from './StaffAccessPolicy.js'
import { type StaffActivityRequest, TeamReader } from './TeamReader.js'

export const listStaffActivity = Effect.fn('Staff.listStaffActivity')(function* (
  actorId: UserId,
  request: StaffActivityRequest,
) {
  yield* requirePermission(actorId, teamManagePermission)
  const teamReader = yield* TeamReader

  return yield* teamReader.activity(request)
})
