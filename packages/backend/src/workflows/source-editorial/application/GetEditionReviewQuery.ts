import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { EditionReviewItems } from '~backend/modules/editorial-work/public.js'
import { EditionReviews } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

export const execute = Effect.fn('SourceEditorial.GetEditionReviewQuery.execute')(function* ({
  actorId,
  itemId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const editionReviewItems = yield* EditionReviewItems
  const editionReviews = yield* EditionReviews

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const { editionId, buildId } = yield* editionReviewItems.links(itemId)

  return yield* editionReviews.read(editionId, buildId)
})
