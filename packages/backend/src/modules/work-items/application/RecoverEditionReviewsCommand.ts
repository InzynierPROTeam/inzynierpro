import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { EditionReviewService } from './edition-review.service.js'

export const recoverEditionReviews = Effect.fn('WorkItems.recoverEditionReviews')(function* () {
  const transaction = yield* Transaction
  const editionReviewService = yield* EditionReviewService

  while (yield* transaction.run(editionReviewService.recoverBuild)) {
    yield* Effect.yieldNow
  }
})
