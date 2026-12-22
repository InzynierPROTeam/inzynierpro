import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type MockExamAttemptId,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { AttemptEndingService } from '~backend/modules/mock-exams/application/AttemptEndingService.js'
import { MockExamRepository } from '~backend/modules/mock-exams/application/MockExamRepository.js'
import { MockExamAttemptNotInProgress } from '~backend/modules/mock-exams/domain/Errors.js'
import { acceptsPause } from '~backend/modules/mock-exams/domain/MockExamClockRules.js'
import { AssignmentService } from '~backend/modules/preparation/application/AssignmentService.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { CurrentAttemptService } from './CurrentAttemptService.js'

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
