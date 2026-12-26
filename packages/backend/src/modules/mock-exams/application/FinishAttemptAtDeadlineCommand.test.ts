import { describe, expect, it } from '@effect/vitest'
import { timeExpiredAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option, Result } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { AttemptDeadlineNotReached } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { settlementServices, storedAttempt } from '../testing/SettlementStubs.js'
import * as FinishAttemptAtDeadlineCommand from './FinishAttemptAtDeadlineCommand.js'

const resumedLater = MockExamAttempt.cases.InProgress.make({
  ...AttemptFixtures.attemptFields,
  closedPauses: [{ pausedAt: AttemptFixtures.minutesIn(2), endedAt: AttemptFixtures.minutesIn(5) }],
})

const jobAt = Effect.fnUntraced(function* (
  attempt: Option.Option<MockExamAttempt>,
  minute: number,
) {
  const journal = makeJournal()

  yield* AttemptFixtures.atMinute(minute)

  const outcome = yield* FinishAttemptAtDeadlineCommand.execute({
    ...AttemptFixtures.attemptKey,
    deadline: AttemptFixtures.minutesIn(10),
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        journal.transaction,
        settlementServices(journal),
        storedAttempt(journal, attempt),
      ),
    ),
    Effect.result,
  )

  return { outcome, entries: journal.entries }
})

describe('FinishAttemptAtDeadlineCommand', () => {
  it.effect('finishes by time from the very moment of the deadline', () =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* jobAt(Option.some(AttemptFixtures.inProgress), 10)

      expect(outcome).toEqual(Result.succeed(true))
      expect(entries).toEqual([
        'begin',
        'lock user',
        'lock attempt',
        `finish ${timeExpiredAttempt}`,
        'commit',
      ])
    }),
  )

  it.effect.each([
    { state: 'missing', attempt: Option.none() },
    { state: 'paused', attempt: Option.some(AttemptFixtures.pausedAt(2)) },
    { state: 'resumed to a later deadline', attempt: Option.some(resumedLater) },
    { state: 'finished', attempt: Option.some(AttemptFixtures.finished) },
    { state: 'abandoned', attempt: Option.some(AttemptFixtures.abandoned) },
  ])('has nothing to finish when the attempt is $state', ({ attempt }) =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* jobAt(attempt, 11)

      expect(outcome).toEqual(Result.succeed(false))
      expect(entries).toEqual(['begin', 'lock user', 'lock attempt', 'commit'])
    }),
  )

  it.effect('fails a job that runs before its deadline', () =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* jobAt(Option.some(AttemptFixtures.inProgress), 9)

      expect(outcome).toEqual(Result.fail(new AttemptDeadlineNotReached()))
      expect(entries).toEqual(['begin', 'lock user', 'lock attempt', 'rollback'])
    }),
  )
})
