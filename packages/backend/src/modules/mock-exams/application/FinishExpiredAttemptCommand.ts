import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { expireDueAttempt } from './AttemptExpiry.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('FinishExpiredAttemptCommand.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const transaction = yield* Transaction
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  yield* expireDueAttempt(transaction, userId, pathId)
})
