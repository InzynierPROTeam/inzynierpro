import { describe, expect, it } from '@effect/vitest'
import { timeExpiredAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { AttemptExpired, MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { attemptRuntime, settlementServices, storedAttempt } from '../testing/SettlementStubs.js'
import { expireDueAttempt, refuseExpired } from './AttemptExpiry.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const { userId, pathId } = AttemptFixtures.attemptKey

const expiry = Transaction.use(transaction => expireDueAttempt(transaction, userId, pathId))

const unfinishedIs = (attempt: Option.Option<MockExamAttempt>) =>
  Layer.mock(MockExamAttemptReader)({
    unfinished: () => Effect.succeed(Option.map(attempt, AttemptFixtures.summaryOf)),
  })

const expiring = ['begin', 'lock user', 'lock attempt']

describe('AttemptExpiry', () => {
  it.effect.each([
    { state: 'missing', attempt: Option.none<MockExamAttempt>() },
    { state: 'still running', attempt: Option.some(AttemptFixtures.inProgress) },
    { state: 'paused', attempt: Option.some(AttemptFixtures.pausedAt(2)) },
  ])('expires nothing when the unfinished attempt is $state', ({ attempt }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(9)

      expect(yield* expiry).toEqual(Option.none())
      expect(journal.entries).toEqual([])
    }).pipe(
      Effect.provide(
        Layer.merge(attemptRuntime(journal, AttemptFixtures.inProgress), unfinishedIs(attempt)),
      ),
    )
  })

  it.effect('finishes a due attempt in a transaction of its own and names it', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(10)

      expect(yield* expiry).toEqual(Option.some(AttemptFixtures.inProgress))
      expect(journal.entries).toEqual([...expiring, `finish ${timeExpiredAttempt}`, 'commit'])
    }).pipe(
      Effect.provide(
        Layer.merge(
          attemptRuntime(journal, AttemptFixtures.inProgress),
          unfinishedIs(Option.some(AttemptFixtures.inProgress)),
        ),
      ),
    )
  })

  it.effect('settles nothing for a due attempt that is gone by the time it is locked', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(10)

      expect(yield* expiry).toEqual(Option.some(AttemptFixtures.inProgress))
      expect(journal.entries).toEqual([...expiring, 'commit'])
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          journal.transaction,
          settlementServices(journal),
          storedAttempt(journal, Option.none()),
          unfinishedIs(Option.some(AttemptFixtures.inProgress)),
        ),
      ),
    )
  })

  it.effect('turns an expired write into a finished exam and a refusal', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const transaction = yield* Transaction

      yield* AttemptFixtures.atMinute(10)

      const failure = yield* Effect.fail(new AttemptExpired()).pipe(
        refuseExpired(transaction, AttemptFixtures.attemptKey),
        Effect.flip,
      )

      expect(failure).toEqual(new MockExamAttemptNotInProgress())
      expect(journal.entries).toEqual([...expiring, `finish ${timeExpiredAttempt}`, 'commit'])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.inProgress)))
  })

  it.effect('leaves every other outcome of the write alone', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const transaction = yield* Transaction
      const refused = refuseExpired(transaction, AttemptFixtures.attemptKey)

      const outcomes = yield* Effect.all([
        Effect.result(refused(Effect.succeed('saved'))),
        Effect.result(refused(Effect.fail(new MockExamAttemptNotInProgress()))),
      ])

      expect(outcomes).toMatchObject([
        { success: 'saved' },
        { failure: new MockExamAttemptNotInProgress() },
      ])
      expect(journal.entries).toEqual([])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.inProgress)))
  })
})
