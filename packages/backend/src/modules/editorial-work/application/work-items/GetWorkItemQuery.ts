import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

export const execute = Effect.fn('EditorialWork.GetWorkItemQuery.execute')(function* ({
  actorId,
  itemId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const workItemReader = yield* WorkItemReader

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const item = yield* workItemReader.find(itemId)

  if (Option.isNone(item)) {
    return yield* new WorkItemNotFound()
  }

  return item.value
})
