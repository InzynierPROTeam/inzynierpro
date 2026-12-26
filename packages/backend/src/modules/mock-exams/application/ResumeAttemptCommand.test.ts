import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { attemptRuntime } from '../testing/SettlementStubs.js'
import { type AttemptDeadline, AttemptDeadlineScheduler } from './ports/AttemptDeadlineScheduler.js'
import * as ResumeAttemptCommand from './ResumeAttemptCommand.js'

const resuming = ['begin', 'lock assignment', 'lock attempt']

describe('ResumeAttemptCommand', () => {
  it.effect('schedules the deadline moved by the pause, in the transaction that saves it', () => {
    const journal = makeJournal()
    const scheduled: Array<AttemptDeadline> = []

    const scheduler = Layer.succeed(AttemptDeadlineScheduler, {
      schedule: deadline =>
        journal.note('schedule').pipe(Effect.map(() => void scheduled.push(deadline))),
    })

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(5)
      yield* ResumeAttemptCommand.execute(AttemptFixtures.attemptKey)

      expect(journal.entries).toEqual([
        ...resuming,
        'AttemptResumed',
        'schedule',
        'read view',
        'commit',
      ])
      expect(scheduled).toEqual([
        { ...AttemptFixtures.attemptKey, deadline: AttemptFixtures.minutesIn(13) },
      ])
    }).pipe(
      Effect.provide(Layer.merge(attemptRuntime(journal, AttemptFixtures.pausedAt(2)), scheduler)),
    )
  })

  it.effect('schedules nothing for an attempt that was not paused', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(5)
      yield* ResumeAttemptCommand.execute(AttemptFixtures.attemptKey)

      expect(journal.entries).toEqual([...resuming, 'read view', 'commit'])
    }).pipe(
      Effect.provide(
        Layer.merge(
          attemptRuntime(journal, AttemptFixtures.inProgress),
          Layer.mock(AttemptDeadlineScheduler)({}),
        ),
      ),
    )
  })

  it.effect('rolls the resumed state back when its deadline cannot be scheduled', () => {
    const journal = makeJournal()
    const unavailable = new InfrastructureError({ service: 'queue', cause: 'down' })

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(5)

      const failure = yield* Effect.flip(ResumeAttemptCommand.execute(AttemptFixtures.attemptKey))

      expect(failure).toBe(unavailable)
      expect(journal.entries).toEqual([...resuming, 'AttemptResumed', 'rollback'])
    }).pipe(
      Effect.provide(
        Layer.merge(
          attemptRuntime(journal, AttemptFixtures.pausedAt(2)),
          Layer.mock(AttemptDeadlineScheduler)({ schedule: () => Effect.fail(unavailable) }),
        ),
      ),
    )
  })
})
