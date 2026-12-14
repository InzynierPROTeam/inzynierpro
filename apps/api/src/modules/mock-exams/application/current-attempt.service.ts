import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { MockExamReader } from '~api/modules/mock-exams/application/mock-exam.reader.js'
import { currentAttempt } from '~api/modules/mock-exams/domain/mock-exam-attempt.rules.js'

export const findCurrentAttempt = Effect.fn('MockExams.findCurrentAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  const mockExamReader = yield* MockExamReader
  const stored = yield* mockExamReader.storedAttempt(userId, pathId, attemptId)
  const now = yield* DateTime.now

  return Option.map(stored, attempt => currentAttempt(attempt, now))
})
