import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { ChamberDataCheckReader } from '../ports/ChamberDataCheckReader.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

export const execute = Effect.fn('EditorialWork.GetChamberDataCheckQuery.execute')(function* ({
  actorId,
  itemId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const chamberDataCheckReader = yield* ChamberDataCheckReader

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const check = yield* chamberDataCheckReader.find(itemId)

  if (Option.isNone(check)) {
    return yield* new WorkItemNotFound()
  }

  return check.value
})
