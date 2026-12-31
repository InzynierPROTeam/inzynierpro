import { Effect, Option } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const execute = Effect.fn('ContentProposals.ImageRequestCommand.execute')(function* (
  input:
    | Parameters<DraftReviewService['Service']['requestImage']>[0]
    | Parameters<DraftReviewService['Service']['reviewImage']>[0],
) {
  const transaction = yield* Transaction
  const draftReviewService = yield* DraftReviewService
  const staffChanges = yield* StaffChanges

  const operation = 'proposal' in input ? 'request_image' : 'decide_image_request'

  const change =
    'proposal' in input
      ? draftReviewService.requestImage(input)
      : draftReviewService.reviewImage(input)

  return yield* transaction.run(
    change.pipe(
      Effect.tap(result =>
        Option.isSome(result)
          ? staffChanges.record({ actorId: input.actorId, operation, resourceId: result.value.id })
          : Effect.void,
      ),
    ),
  )
})
