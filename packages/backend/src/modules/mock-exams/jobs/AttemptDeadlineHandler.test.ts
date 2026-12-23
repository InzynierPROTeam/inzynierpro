import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Layer } from 'effect'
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
import * as AttemptDeadlineHandler from './AttemptDeadlineHandler.js'

const lockingOnly = (attempt: MockExamAttempt) =>
  Layer.mergeAll(
    Layer.mock(MockExamAttemptRepository)({ lock: () => Effect.succeedSome(attempt) }),
    Layer.mock(UserLockService)({ lockUser: () => Effect.void }),
    Layer.succeed(Transaction, Transaction.of({ run: operation => operation })),
    Layer.mock(ExamStatisticsRepository)({}),
    Layer.mock(LearningRewardsService)({}),
    Layer.mock(PreparationReader)({}),
    Layer.mock(StreakActivityService)({}),
    Layer.mock(WrittenReviewService)({}),
  )

const runJobAt = (attempt: MockExamAttempt, now: DateTime.Utc) =>
  TestClock.setTime(DateTime.toEpochMillis(now)).pipe(
    Effect.andThen(
      AttemptDeadlineHandler.handle({
        attemptId: attempt.id,
        userId: attempt.userId,
        pathId: attempt.pathId,
        deadline: AttemptFixtures.minutesIn(10),
      }),
    ),
    Effect.provide(lockingOnly(attempt)),
  )

describe('AttemptDeadlineHandler', () => {
  it.effect('fails a job that runs before its deadline, so it is retried', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        runJobAt(AttemptFixtures.inProgress, AttemptFixtures.startedAt),
      )

      expect(failure).toEqual(new AttemptDeadlineNotReached())
    }),
  )

  it.effect.each([
    { state: 'paused', attempt: AttemptFixtures.pausedAt(2) },
    {
      state: 'resumed to a later deadline',
      attempt: MockExamAttempt.cases.InProgress.make({
        ...AttemptFixtures.attemptFields,
        closedPauses: [
          { pausedAt: AttemptFixtures.minutesIn(2), endedAt: AttemptFixtures.minutesIn(5) },
        ],
      }),
    },
    { state: 'abandoned', attempt: AttemptFixtures.abandoned },
  ])('skips the job of an attempt $state without writing', ({ attempt }) =>
    Effect.gen(function* () {
      expect(yield* runJobAt(attempt, AttemptFixtures.minutesIn(11))).toBe(jobSkipped)
    }),
  )
})
