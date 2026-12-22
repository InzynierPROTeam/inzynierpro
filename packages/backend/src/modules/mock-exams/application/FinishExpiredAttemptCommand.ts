import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { expireAttempt, findDueAttempt } from './AttemptFinalization.js'
import { requireExamAccess } from './ExamAccess.js'

export const execute = Effect.fn('FinishExpiredAttemptCommand.execute')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction

  yield* requireExamAccess(userId, pathId)

  const due = yield* findDueAttempt(userId, pathId)

  if (Option.isSome(due)) {
    yield* transaction.run(expireAttempt({ userId, pathId, attemptId: due.value.id }))
  }
})
