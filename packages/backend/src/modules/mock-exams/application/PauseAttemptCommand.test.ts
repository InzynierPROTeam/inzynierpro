import { describe, expect, it } from '@effect/vitest'
import { timeExpiredAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { attemptRuntime } from '../testing/SettlementStubs.js'
import * as PauseAttemptCommand from './PauseAttemptCommand.js'

const pausing = ['begin', 'lock assignment', 'lock attempt']

describe('PauseAttemptCommand', () => {
  it.effect('saves the pause in one transaction', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(3)
      yield* PauseAttemptCommand.execute(AttemptFixtures.attemptKey)

      expect(journal.entries).toEqual([...pausing, 'AttemptPaused', 'read view', 'commit'])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.inProgress)))
  })

  it.effect('accepts pausing a paused attempt without writing', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(3)
      yield* PauseAttemptCommand.execute(AttemptFixtures.attemptKey)

      expect(journal.entries).toEqual([...pausing, 'read view', 'commit'])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.pausedAt(2))))
  })

  it.effect('finishes an expired attempt instead of pausing it, then refuses', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(10)

      const failure = yield* Effect.flip(PauseAttemptCommand.execute(AttemptFixtures.attemptKey))

      expect(failure).toEqual(new MockExamAttemptNotInProgress())
      expect(journal.entries).toContain(`finish ${timeExpiredAttempt}`)
      expect(journal.entries).not.toContain('AttemptPaused')
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.inProgress)))
  })
})
