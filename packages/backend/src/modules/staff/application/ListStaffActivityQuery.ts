import { teamManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'

import * as StaffActorPolicy from '../domain/StaffActorPolicy.js'
import { type StaffActivityPageRequest, TeamReader } from './ports/TeamReader.js'
import { StaffAccess } from './StaffAccess.js'

type Input = {
  readonly actorId: UserId
  readonly page: StaffActivityPageRequest
}

export const execute = Effect.fn('Staff.ListStaffActivityQuery.execute')(function* ({
  actorId,
  page,
}: Input) {
  const staffAccess = yield* StaffAccess
  const teamReader = yield* TeamReader

  yield* staffAccess.require(actorId, teamManagePermission)

  const activity = yield* teamReader.findActivityPage(page)

  return mapOffsetPage(activity, StaffActorPolicy.toActivityEntry)
})
