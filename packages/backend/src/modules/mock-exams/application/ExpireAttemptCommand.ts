import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { AttemptEndingService } from './AttemptEndingService.js'

export const expireAttemptBeforeRead = Effect.fn('MockExams.expireAttemptBeforeRead')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const transaction = yield* Transaction
  const attemptEndingService = yield* AttemptEndingService
  yield* transaction.run(attemptEndingService.finishIfExpired(userId, pathId, attemptId))
})

export const expireUnfinishedAttemptBeforeRead = Effect.fn(
  'MockExams.expireUnfinishedAttemptBeforeRead',
)(function* (userId: UserId, pathId: QualificationPathId) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const mockExamReader = yield* MockExamReader
  const unfinished = yield* mockExamReader.unfinishedAttempt(userId, pathId)

  if (Option.isSome(unfinished)) {
    const transaction = yield* Transaction
    const attemptEndingService = yield* AttemptEndingService
    yield* transaction.run(
      attemptEndingService.finishIfExpired(userId, pathId, unfinished.value.id),
    )
  }
})
