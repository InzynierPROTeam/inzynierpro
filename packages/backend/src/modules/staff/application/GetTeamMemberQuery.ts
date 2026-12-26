import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { StaffAccess } from './StaffAccess.js'
import * as TeamMemberLookup from './TeamMemberLookup.js'

type Input = {
  readonly actorId: UserId
  readonly userId: UserId
}

export const execute = Effect.fn('Staff.GetTeamMemberQuery.execute')(function* ({
  actorId,
  userId,
}: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(actorId, teamManagePermission)

  return yield* TeamMemberLookup.requireTeamMember(userId)
})
