import { contentEditPermission, contentVerifyPermission } from '@inzpro/domain/common/permission'
import { verificationFailed } from '@inzpro/domain/modules/learning-content/question-draft'
import { DateTime, Effect } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Routing = Parameters<DraftReviewService['Service']['route']>[0]

export const execute = Effect.fn('ContentProposals.RouteDraftCommand.execute')(function* (
  routing: Omit<Routing, 'now'>,
) {
  const transaction = yield* Transaction
  const staffAccess = yield* StaffAccess
  const draftReviewService = yield* DraftReviewService
  const now = yield* DateTime.now

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffAccess.require(
        routing.actorId,
        routing.state === verificationFailed ? contentEditPermission : contentVerifyPermission,
      )

      return yield* draftReviewService.route({ ...routing, now })
    }),
  )
})
