import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Layer, Option, Struct } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { TestClock } from 'effect/testing'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { LearningRewardsService } from '~backend/modules/learning-xp/public.js'
import { PreparationReader } from '~backend/modules/preparation/public.js'
import { StreakActivityService } from '~backend/modules/streak/public.js'
import { WrittenReviewService } from '~backend/modules/written-study/public.js'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'

import { ExamStatisticsRepository } from '../application/ports/ExamStatisticsRepository.js'
import { MockExamAttemptRepository } from '../application/ports/MockExamAttemptRepository.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { AttemptDeadlineNotReached } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as InMemoryMockExams from '../testing/InMemoryMockExams.js'
import * as AttemptDeadlineHandler from './AttemptDeadlineHandler.js'

const untouched = Layer.mergeAll(
  Layer.mock(ExamStatisticsRepository)({}),
  Layer.mock(LearningRewardsService)({}),
  Layer.mock(PreparationReader)({}),
  Layer.mock(StreakActivityService)({}),
  Layer.mock(WrittenReviewService)({}),
)

const dependencies = Layer.mergeAll(
  InMemoryMockExams.layer(AttemptFixtures.emptyPaper),
  Layer.mock(UserLockService)({ lockUser: () => Effect.void }),
  Layer.succeed(Transaction, Transaction.of({ run: operation => operation })),
  untouched,
).pipe(Layer.provide(SecureRandom.layerWebCrypto))

const { userId, startedAt } = AttemptFixtures.attemptFields
const deadline = AttemptFixtures.minutesIn(10)

const startedAttempt = Effect.gen(function* () {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  const attemptId = yield* mockExamAttemptRepository.create(AttemptFixtures.newAttempt)

  const attempt = yield* mockExamAttemptRepository.lock({ userId, attemptId })

  return Option.getOrThrow(attempt)
})

const runJobAt = (attempt: MockExamAttempt, now: DateTime.Utc) =>
  TestClock.setTime(DateTime.toEpochMillis(now)).pipe(
    Effect.andThen(AttemptDeadlineHandler.handle({ attemptId: attempt.id, userId, deadline })),
  )

const fields = (attempt: MockExamAttempt) => Struct.omit(attempt, ['_tag'])

describe('AttemptDeadlineHandler', () => {
  it.effect('fails a job that runs before its deadline, so it is retried', () =>
    Effect.gen(function* () {
      const attempt = yield* startedAttempt

      const failure = yield* Effect.flip(runJobAt(attempt, startedAt))

      expect(failure).toEqual(new AttemptDeadlineNotReached())
    }).pipe(Effect.provide(dependencies)),
  )

  it.effect.each([
    {
      attempt: 'paused',
      changed: (attempt: MockExamAttempt) =>
        MockExamAttempt.cases.Paused.make({
          ...fields(attempt),
          pausedAt: AttemptFixtures.minutesIn(2),
        }),
    },
    {
      attempt: 'resumed to a later deadline',
      changed: (attempt: MockExamAttempt) =>
        MockExamAttempt.cases.InProgress.make({
          ...fields(attempt),
          closedPauses: [
            { pausedAt: AttemptFixtures.minutesIn(2), endedAt: AttemptFixtures.minutesIn(5) },
          ],
        }),
    },
    {
      attempt: 'abandoned',
      changed: (attempt: MockExamAttempt) =>
        MockExamAttempt.cases.Abandoned.make({
          ...fields(attempt),
          abandonedAt: AttemptFixtures.minutesIn(2),
        }),
    },
  ])('skips the job of an attempt $attempt', ({ changed }) =>
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository
      const attempt = yield* startedAttempt
      const next = changed(attempt)

      if (!MockExamAttempt.guards.Finished(next)) {
        yield* mockExamAttemptRepository.save(next)
      }

      expect(yield* runJobAt(attempt, AttemptFixtures.minutesIn(11))).toBe(jobSkipped)
      expect(yield* mockExamAttemptRepository.lock({ userId, attemptId: attempt.id })).toEqual(
        Option.some(next),
      )
    }).pipe(Effect.provide(dependencies)),
  )
})
