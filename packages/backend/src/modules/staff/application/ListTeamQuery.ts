import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { TeamReader, type TeamPageRequest } from './ports/TeamReader.js'
import { StaffAccess } from './StaffAccess.js'

type Input = {
  readonly actorId: UserId
  readonly page: TeamPageRequest
}

export const execute = Effect.fn('Staff.ListTeamQuery.execute')(function* ({
  actorId,
  page,
}: Input) {
  const staffAccess = yield* StaffAccess
  const teamReader = yield* TeamReader

  yield* staffAccess.require(actorId, teamManagePermission)

  return yield* teamReader.findMemberPage(page)
})
