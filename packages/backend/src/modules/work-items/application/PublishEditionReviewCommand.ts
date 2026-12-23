import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditionWriteService } from '~backend/modules/learning-content/application/EditionWriteService.js'
import { StaffChanges } from '~backend/modules/staff/public.js'

import { getEditionReviewLinks } from './EditionReviewQuery.js'
import { EditionReviewService } from './EditionReviewService.js'

export const publishEditionReview = Effect.fn('WorkItems.publishEditionReview')(function* (
  userId: UserId,
  id: WorkItemId,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const editionWriteService = yield* EditionWriteService
  const editionReviewService = yield* EditionReviewService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffChanges.lockAccess
      const { editionId } = yield* getEditionReviewLinks(userId, id)
      const edition = yield* editionWriteService.publishReviewed(userId, editionId)
      yield* editionReviewService.finishReviews(userId, editionId)

      return edition
    }),
  )
})
