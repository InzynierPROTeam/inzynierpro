import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import { WorkItemReader } from '../ports/WorkItemReader.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly page: OffsetPageRequest<never>
}

export const execute = Effect.fn('EditorialWork.ListWorkHistoryQuery.execute')(function* ({
  actorId,
  itemId,
  page,
}: Input) {
  const staffAccess = yield* StaffAccess
  const workItemReader = yield* WorkItemReader

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  return yield* workItemReader.history(itemId, page)
})
