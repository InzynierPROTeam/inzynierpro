import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { EditionReviewService } from './EditionReviewService.js'

export const recoverEditionReviews = Effect.fn('WorkItems.recoverEditionReviews')(function* () {
  const transaction = yield* Transaction
  const editionReviewService = yield* EditionReviewService

  while (yield* transaction.run(editionReviewService.recoverBuild)) {
    yield* Effect.yieldNow
  }
})
