import {
  anotherAttemptInProgress,
  noRetryQuestions,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptKey, MockExamAttempt } from '../domain/MockExamAttempt.js'
import { MockExamRetryUnavailable } from '../domain/MockExamErrors.js'
import * as RetryPolicy from '../domain/RetryPolicy.js'
import { createAttempt } from './AttemptCreation.js'
import { expireDueAttempt } from './AttemptExpiry.js'
import { type AttemptView, readStoredAttemptView } from './AttemptView.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const execute = Effect.fn('StartRetryCommand.execute')(function* (source: AttemptKey) {
  const preparationAccessService = yield* PreparationAccessService
  const { userId, pathId } = source
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })

  const startAfter = (due: Option.Option<MockExamAttempt>) =>
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const { goal } = yield* requireLockedExamAccess(userId, pathId)
      const found = yield* mockExamAttemptReader.unfinished(userId, pathId)
      const unfinished = Option.map(found, ({ attempt }) => attempt)
      const now = yield* DateTime.now

      if (Option.exists(unfinished, attempt => AttemptClockPolicy.isDue(attempt, now))) {
        return Option.none()
      }

      const resumed = Option.orElse(unfinished, () => due).pipe(
        Option.filter(attempt => Option.contains(attempt.retryOf, source.attemptId)),
      )

      if (Option.isSome(resumed)) {
        const attemptId = resumed.value.id

        return Option.some(yield* readStoredAttemptView({ userId, pathId, attemptId }))
      }

      if (Option.isSome(unfinished)) {
        return yield* new MockExamRetryUnavailable({ reason: anotherAttemptInProgress })
      }

      const retrySource = yield* mockExamAttemptRepository.retrySource(source)
      const permitted = Option.filter(retrySource, RetryPolicy.permitsRetry)

      const questions = Option.isSome(permitted)
        ? yield* mockExamAttemptRepository.retryableQuestions(source.attemptId)
        : []

      if (Option.isNone(permitted) || questions.length === 0) {
        return yield* new MockExamRetryUnavailable({ reason: noRetryQuestions })
      }

      const attemptId = yield* createAttempt(
        {
          userId,
          pathId,
          goalVersion: goal.version,
          blueprintId: permitted.value.blueprintId,
          blueprintVersion: permitted.value.blueprintVersion,
          retryOf: Option.some(source.attemptId),
        },
        permitted.value.duration,
        questions,
      )

      return Option.some(yield* readStoredAttemptView({ userId, pathId, attemptId }))
    })

  const started = yield* expireDueAttempt(transaction, userId, pathId).pipe(
    Effect.flatMap(due => transaction.run(startAfter(due))),
    Effect.repeat({ until: Option.isSome<AttemptView> }),
  )

  return started.value
})
