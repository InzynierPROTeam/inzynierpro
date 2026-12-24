import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import type { OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { EditionReviews } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { InvalidWorkChange } from '../domain/Errors.js'
import { WorkReader } from './WorkReader.js'

export const getEditionReviewLinks = Effect.fn('WorkItems.getEditionReviewLinks')(function* (
  userId: UserId,
  id: WorkItemId,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, workItemsHandlePermission))
  const links = yield* WorkReader.use(reader => reader.editionReview(id))

  if (Option.isNone(links)) {
    return yield* new InvalidWorkChange()
  }

  return links.value
})

export const getWorkEditionReview = Effect.fn('WorkItems.getWorkEditionReview')(function* (
  userId: UserId,
  id: WorkItemId,
) {
  const { editionId, buildId } = yield* getEditionReviewLinks(userId, id)

  const editionReviews = yield* EditionReviews

  return yield* editionReviews.read(editionId, buildId)
})

export const listWorkEditionReviewChanges = Effect.fn('WorkItems.listWorkEditionReviewChanges')(
  function* (userId: UserId, id: WorkItemId, query: OffsetPageRequest<never>) {
    const { editionId, buildId } = yield* getEditionReviewLinks(userId, id)

    const editionReviews = yield* EditionReviews

    return yield* editionReviews.listChanges(editionId, buildId, query)
  },
)
