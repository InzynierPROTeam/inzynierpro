import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'

import * as StaffActorPolicy from '../domain/StaffActorPolicy.js'
import { type AccessHistoryPageRequest, TeamReader } from './ports/TeamReader.js'
import { StaffAccess } from './StaffAccess.js'
import * as TeamMemberLookup from './TeamMemberLookup.js'

type Input = {
  readonly actorId: UserId
  readonly userId: UserId
  readonly page: AccessHistoryPageRequest
}

export const execute = Effect.fn('Staff.ListAccessHistoryQuery.execute')(function* ({
  actorId,
  userId,
  page,
}: Input) {
  const staffAccess = yield* StaffAccess
  const teamReader = yield* TeamReader

  yield* staffAccess.require(actorId, teamManagePermission)
  yield* TeamMemberLookup.requireTeamMember(userId)

  const history = yield* teamReader.findAccessHistoryPage(userId, page)

  return mapOffsetPage(history, StaffActorPolicy.toAccessHistoryEntry)
})
