import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { EditionWriteService } from '~api/modules/learning-content/application/edition-write.service.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'

import { getEditionReviewLinks } from './edition-review.query.js'
import { EditionReviewService } from './edition-review.service.js'

export const publishEditionReview = Effect.fn('WorkItems.publishEditionReview')(function* (
  userId: UserId,
  id: WorkItemId,
) {
  const transaction = yield* Transaction
  const staffAccountService = yield* StaffAccountService
  const editionWriteService = yield* EditionWriteService
  const editionReviewService = yield* EditionReviewService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffAccountService.lockManagement
      const { editionId } = yield* getEditionReviewLinks(userId, id)
      const edition = yield* editionWriteService.publishReviewed(userId, editionId)
      yield* editionReviewService.finishReviews(userId, editionId)

      return edition
    }),
  )
})
