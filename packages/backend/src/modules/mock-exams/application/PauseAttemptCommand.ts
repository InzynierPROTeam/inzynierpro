import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type MockExamAttemptId,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { AttemptEndingService } from '~api/modules/mock-exams/application/attempt-ending.service.js'
import { MockExamRepository } from '~api/modules/mock-exams/application/mock-exam.repository.js'
import { MockExamAttemptNotInProgress } from '~api/modules/mock-exams/domain/errors.js'
import { acceptsPause } from '~api/modules/mock-exams/domain/mock-exam-clock.rules.js'
import { AssignmentService } from '~api/modules/preparation/application/assignment.service.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { CurrentAttemptService } from './current-attempt.service.js'

export const pauseAttempt = Effect.fn('MockExams.pauseAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const mockExamRepository = yield* MockExamRepository
  const transaction = yield* Transaction
  const currentAttemptService = yield* CurrentAttemptService
  const assignmentService = yield* AssignmentService

  const attemptEndingService = yield* AttemptEndingService
  yield* transaction.run(attemptEndingService.finishIfExpired(userId, pathId, attemptId))

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* assignmentService.lockForShare(userId, pathId)
      const clock = yield* mockExamRepository.lockAttempt(userId, pathId, attemptId)

      if (Option.isNone(clock)) {
        return Option.none()
      }

      if (clock.value.status !== pausedAttempt) {
        const now = yield* DateTime.now

        if (!acceptsPause(clock.value, now)) {
          return yield* new MockExamAttemptNotInProgress()
        }

        yield* mockExamRepository.changeAttemptStatus(attemptId, pausedAttempt)
        yield* mockExamRepository.startPause(attemptId, now)
      }

      return yield* currentAttemptService.find(userId, pathId, attemptId)
    }),
  )
})
