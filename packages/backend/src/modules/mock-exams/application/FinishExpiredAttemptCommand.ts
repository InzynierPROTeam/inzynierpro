import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { expireDueAttempt } from './AttemptExpiry.js'
import { requireExamAccess } from './ExamAccess.js'

export const execute = Effect.fn('FinishExpiredAttemptCommand.execute')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction

  yield* requireExamAccess(userId, pathId)
  yield* expireDueAttempt(transaction, userId, pathId)
})
