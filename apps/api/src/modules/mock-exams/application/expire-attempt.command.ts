import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { MockExamReader } from '~api/modules/mock-exams/application/mock-exam.reader.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { finishAttemptIfExpired } from './attempt-expiration.transaction.js'

export const expireAttemptBeforeRead = Effect.fn('MockExams.expireAttemptBeforeRead')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  yield* finishAttemptIfExpired(userId, pathId, attemptId)
})

export const expireUnfinishedAttemptBeforeRead = Effect.fn(
  'MockExams.expireUnfinishedAttemptBeforeRead',
)(function* (userId: UserId, pathId: QualificationPathId) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const mockExamReader = yield* MockExamReader
  const unfinished = yield* mockExamReader.unfinishedAttempt(userId, pathId)

  if (Option.isSome(unfinished)) {
    yield* finishAttemptIfExpired(userId, pathId, unfinished.value.id)
  }
})
