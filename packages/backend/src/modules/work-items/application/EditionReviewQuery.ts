import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import type { OffsetPageRequest } from '~api/lib/offset-pagination.js'
import {
  readEditionReview,
  listEditionReviewChanges,
} from '~api/modules/learning-content/application/edition-review.query.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'

import { InvalidWorkChange } from '../domain/errors.js'
import { WorkReader } from './work.reader.js'

export const getEditionReviewLinks = Effect.fn('WorkItems.getEditionReviewLinks')(function* (
  userId: UserId,
  id: WorkItemId,
) {
  yield* requirePermission(userId, workItemsHandlePermission)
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

  return yield* readEditionReview(editionId, buildId)
})

export const listWorkEditionReviewChanges = Effect.fn('WorkItems.listWorkEditionReviewChanges')(
  function* (userId: UserId, id: WorkItemId, query: OffsetPageRequest<never>) {
    const { editionId, buildId } = yield* getEditionReviewLinks(userId, id)

    return yield* listEditionReviewChanges(editionId, buildId, query)
  },
)
