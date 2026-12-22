import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  inProgressAttempt,
  type MockExamAttemptId,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { scheduleAttemptDeadline } from '~api/modules/mock-exams/application/attempt-deadline.job.js'
import { AttemptEndingService } from '~api/modules/mock-exams/application/attempt-ending.service.js'
import { MockExamRepository } from '~api/modules/mock-exams/application/mock-exam.repository.js'
import { MockExamAttemptNotInProgress } from '~api/modules/mock-exams/domain/errors.js'
import { AssignmentService } from '~api/modules/preparation/application/assignment.service.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { CurrentAttemptService } from './current-attempt.service.js'

export const resumeAttempt = Effect.fn('MockExams.resumeAttempt')(function* (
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

      if (clock.value.status === inProgressAttempt) {
        return yield* currentAttemptService.find(userId, pathId, attemptId)
      }

      if (clock.value.status !== pausedAttempt) {
        return yield* new MockExamAttemptNotInProgress()
      }

      yield* mockExamRepository.endOpenPause(attemptId, yield* DateTime.now)
      yield* mockExamRepository.changeAttemptStatus(attemptId, inProgressAttempt)
      const attempt = yield* currentAttemptService.find(userId, pathId, attemptId)

      if (Option.isSome(attempt)) {
        yield* scheduleAttemptDeadline({
          attemptId,
          userId,
          qualificationPathId: pathId,
          deadline: attempt.value.deadline,
        })
      }

      return attempt
    }),
  )
})
