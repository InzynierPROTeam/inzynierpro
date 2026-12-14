import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { findCurrentAttempt } from '~api/modules/mock-exams/application/current-attempt.service.js'
import { MockExamReader } from '~api/modules/mock-exams/application/mock-exam.reader.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

export const getLatestMockExamAttempt = Effect.fn('MockExams.getLatestMockExamAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const mockExamReader = yield* MockExamReader
  const latestAttemptId = yield* mockExamReader.latestAttemptId(userId, pathId)

  return yield* Option.match(latestAttemptId, {
    onNone: () => Effect.succeedNone,
    onSome: attemptId => findCurrentAttempt(userId, pathId, attemptId),
  })
})
