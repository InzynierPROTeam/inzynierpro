import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { WorkItemReader } from '../ports/WorkItemReader.js'

export const execute = Effect.fn('EditorialWork.GetWorkCountsQuery.execute')(function* (
  actorId: UserId,
) {
  const staffAccess = yield* StaffAccess
  const workItemReader = yield* WorkItemReader

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  return yield* workItemReader.counts(actorId)
})
