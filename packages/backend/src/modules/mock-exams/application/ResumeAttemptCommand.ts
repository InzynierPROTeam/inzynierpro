import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  inProgressAttempt,
  type MockExamAttemptId,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { scheduleAttemptDeadline } from '~backend/modules/mock-exams/application/AttemptDeadlineJob.js'
import { AttemptEndingService } from '~backend/modules/mock-exams/application/AttemptEndingService.js'
import { MockExamRepository } from '~backend/modules/mock-exams/application/MockExamRepository.js'
import { MockExamAttemptNotInProgress } from '~backend/modules/mock-exams/domain/Errors.js'
import { AssignmentService } from '~backend/modules/preparation/application/AssignmentService.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { CurrentAttemptService } from './CurrentAttemptService.js'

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
