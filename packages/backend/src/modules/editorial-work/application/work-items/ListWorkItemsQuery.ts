import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { type QueueFilter, WorkItemReader } from '../ports/WorkItemReader.js'

type Input = {
  readonly actorId: UserId
  readonly filter: QueueFilter
}

export const execute = Effect.fn('EditorialWork.ListWorkItemsQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const workItemReader = yield* WorkItemReader

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  return yield* workItemReader.list(actorId, filter)
})
