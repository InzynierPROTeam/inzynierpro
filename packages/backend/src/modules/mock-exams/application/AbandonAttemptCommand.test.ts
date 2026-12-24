import { describe, expect, it } from '@effect/vitest'
import { timeExpiredAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { attemptRuntime } from '../testing/SettlementStubs.js'
import * as AbandonAttemptCommand from './AbandonAttemptCommand.js'

const abandonment = ['begin', 'lock user', 'lock assignment', 'lock attempt']

describe('AbandonAttemptCommand', () => {
  it.effect("abandons a running attempt under the learner's locks, in one transaction", () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(3)
      yield* AbandonAttemptCommand.execute(AttemptFixtures.attemptKey)

      expect(journal.entries).toEqual([...abandonment, 'AttemptAbandoned', 'read view', 'commit'])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.inProgress)))
  })

  it.effect('finishes an expired attempt by time instead, then refuses', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(11)

      const failure = yield* Effect.flip(AbandonAttemptCommand.execute(AttemptFixtures.attemptKey))

      expect(failure).toEqual(new MockExamAttemptNotInProgress())
      expect(journal.entries).toEqual([
        ...abandonment,
        'rollback',
        'begin',
        'lock user',
        'lock attempt',
        `finish ${timeExpiredAttempt}`,
        'commit',
      ])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.inProgress)))
  })

  it.effect('accepts abandoning an abandoned attempt without writing', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(5)
      yield* AbandonAttemptCommand.execute(AttemptFixtures.attemptKey)

      expect(journal.entries).toEqual([...abandonment, 'read view', 'commit'])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.abandoned)))
  })
})
