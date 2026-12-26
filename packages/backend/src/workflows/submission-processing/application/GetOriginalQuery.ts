import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { WorkItemNotFound } from '~backend/modules/editorial-work/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly redactionId: Uuid
}

export const execute = Effect.fn('SubmissionProcessing.GetOriginalQuery.execute')(function* ({
  actorId,
  itemId,
  redactionId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const submissionsForEditors = yield* SubmissionsForEditors

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const original = yield* submissionsForEditors.original(itemId, redactionId)

  if (Option.isNone(original)) {
    return yield* new WorkItemNotFound()
  }

  return { original: original.value }
})
