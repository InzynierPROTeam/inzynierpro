import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  abandonedAttempt,
  finishedAttempt,
  type MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { AttemptEndingService } from '~backend/modules/mock-exams/application/AttemptEndingService.js'
import { MockExamRepository } from '~backend/modules/mock-exams/application/MockExamRepository.js'
import { MockExamAttemptNotInProgress } from '~backend/modules/mock-exams/domain/Errors.js'
import {
  attemptEnding,
  isDueToExpire,
} from '~backend/modules/mock-exams/domain/MockExamClockRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { CurrentAttemptService } from './CurrentAttemptService.js'

export const abandonAttempt = Effect.fn('MockExams.abandonAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const mockExamRepository = yield* MockExamRepository
  const transaction = yield* Transaction
  const currentAttemptService = yield* CurrentAttemptService

  const attempt = yield* transaction.run(
    Effect.gen(function* () {
      const attemptEndingService = yield* AttemptEndingService

      const clock = yield* attemptEndingService.lockAttemptForEnding(userId, pathId, attemptId)

      if (Option.isNone(clock)) {
        return Option.none()
      }

      const now = yield* DateTime.now

      if (isDueToExpire(clock.value, now)) {
        yield* attemptEndingService.endLockedAttempt(userId, pathId, attemptId, clock.value, now)
      } else if (
        clock.value.status !== abandonedAttempt &&
        clock.value.status !== finishedAttempt
      ) {
        const ending = attemptEnding(clock.value, now)

        yield* mockExamRepository.endOpenPause(attemptId, ending.finishedAt)
        yield* mockExamRepository.abandonAttempt(attemptId, {
          ...ending,
          status: abandonedAttempt,
        })
      }

      return yield* currentAttemptService.find(userId, pathId, attemptId)
    }),
  )

  if (Option.isSome(attempt) && attempt.value.status === finishedAttempt) {
    return yield* new MockExamAttemptNotInProgress()
  }

  return attempt
})
