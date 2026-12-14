import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  abandonedAttempt,
  finishedAttempt,
  type MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { AttemptEndingService } from '~api/modules/mock-exams/application/attempt-ending.service.js'
import { MockExamRepository } from '~api/modules/mock-exams/application/mock-exam.repository.js'
import { MockExamAttemptNotInProgress } from '~api/modules/mock-exams/domain/errors.js'
import {
  attemptEnding,
  isDueToExpire,
} from '~api/modules/mock-exams/domain/mock-exam-clock.rules.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { CurrentAttemptService } from './current-attempt.service.js'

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
