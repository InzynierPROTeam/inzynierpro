import { DateTime, Effect } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

const claimHours = 2

type Claim = Parameters<DraftReviewService['Service']['claim']>[0]

export const execute = Effect.fn('ContentProposals.ClaimDraftsCommand.execute')(function* (
  input: Omit<Claim, 'now' | 'until'>,
) {
  const transaction = yield* Transaction
  const draftReviewService = yield* DraftReviewService
  const now = yield* DateTime.now

  return yield* transaction.run(
    draftReviewService.claim({ ...input, now, until: DateTime.add(now, { hours: claimHours }) }),
  )
})
