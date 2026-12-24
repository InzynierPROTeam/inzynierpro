import { describe, expect, it } from '@effect/vitest'
import {
  submittedAttempt,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option, Result } from 'effect'
import { noLearningRewards } from '~backend/modules/learning-xp/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { attemptRuntime, settlementServices, storedAttempt } from '../testing/SettlementStubs.js'
import * as FinishAttemptCommand from './FinishAttemptCommand.js'
import { MockExamAttemptNotFound } from './MockExamApplicationErrors.js'

const locking = ['begin', 'lock user', 'lock assignment', 'lock attempt']

const finishing = Effect.fnUntraced(function* (attempt: MockExamAttempt, minute: number) {
  const journal = makeJournal()

  yield* AttemptFixtures.atMinute(minute)

  const outcome = yield* FinishAttemptCommand.execute(AttemptFixtures.attemptKey).pipe(
    Effect.provide(attemptRuntime(journal, attempt)),
    Effect.result,
  )

  return { outcome, entries: journal.entries }
})

describe('FinishAttemptCommand', () => {
  it.effect.each([
    { moment: 'before the deadline', minute: 4, endReason: submittedAttempt },
    { moment: 'at the deadline', minute: 10, endReason: timeExpiredAttempt },
  ])('ends a running attempt as $endReason $moment', ({ minute, endReason }) =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* finishing(AttemptFixtures.inProgress, minute)

      expect(Result.map(outcome, ({ rewards }) => rewards)).toEqual(
        Result.succeed(noLearningRewards),
      )
      expect(entries).toEqual([...locking, `finish ${endReason}`, 'read view', 'commit'])
    }),
  )

  it.effect('answers a repeated finish without settling the exam again', () =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* finishing(AttemptFixtures.finished, 5)

      expect(Result.map(outcome, ({ rewards }) => rewards)).toEqual(
        Result.succeed(noLearningRewards),
      )
      expect(entries).toEqual([...locking, 'read view', 'commit'])
    }),
  )

  it.effect('refuses to finish an abandoned attempt', () =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* finishing(AttemptFixtures.abandoned, 5)

      expect(outcome).toEqual(Result.fail(new MockExamAttemptNotInProgress()))
      expect(entries).toEqual([...locking, 'rollback'])
    }),
  )

  it.effect('finds no attempt behind a key that locks nothing', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(FinishAttemptCommand.execute(AttemptFixtures.attemptKey))

      expect(failure).toEqual(new MockExamAttemptNotFound())
      expect(journal.entries).toEqual([...locking, 'rollback'])
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          journal.transaction,
          settlementServices(journal),
          storedAttempt(journal, Option.none()),
        ),
      ),
    )
  })
})
