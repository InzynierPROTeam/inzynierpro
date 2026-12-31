import { Effect } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const execute = Effect.fn('ContentProposals.ImageRequestCommand.execute')(function* (
  input:
    | Parameters<DraftReviewService['Service']['requestImage']>[0]
    | Parameters<DraftReviewService['Service']['reviewImage']>[0],
) {
  const transaction = yield* Transaction
  const draftReviewService = yield* DraftReviewService

  return yield* transaction.run(
    'proposal' in input
      ? draftReviewService.requestImage(input)
      : draftReviewService.reviewImage(input),
  )
})
