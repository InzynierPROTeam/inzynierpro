import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { storedAttempt } from '../testing/SettlementStubs.js'
import { transitionAttempt } from './AttemptTransition.js'
import { MockExamAttemptNotFound } from './MockExamApplicationErrors.js'
import { MockExamAttemptRepository, type PauseTotals } from './ports/MockExamAttemptRepository.js'

const resume = transitionAttempt(AttemptFixtures.attemptKey, at =>
  MockExamAttemptDecider.AttemptCommand.cases.Resume.make({ at }),
)

describe('AttemptTransition', () => {
  it.effect('finds no attempt behind a key that locks nothing', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(resume)

      expect(failure).toEqual(new MockExamAttemptNotFound())
      expect(journal.entries).toEqual(['lock assignment', 'lock attempt'])
    }).pipe(
      Effect.provide(
        Layer.merge(
          LearnerPathFixtures.lockableAccess(journal),
          storedAttempt(journal, Option.none()),
        ),
      ),
    )
  })

  it.effect('saves the next state with the pause time it now counts', () => {
    const journal = makeJournal()
    const saved: Array<PauseTotals> = []

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(5)

      const resumed = yield* resume

      expect(Option.map(resumed, attempt => attempt._tag)).toEqual(Option.some('InProgress'))
      expect(saved).toEqual([{ pauseCount: 1, pauseSeconds: 180 }])
    }).pipe(
      Effect.provide(
        Layer.merge(
          LearnerPathFixtures.lockableAccess(journal),
          Layer.mock(MockExamAttemptRepository)({
            lock: () => Effect.succeedSome(AttemptFixtures.pausedAt(2)),
            save: (_attempt, _event, pauses) => Effect.sync(() => void saved.push(pauses)),
          }),
        ),
      ),
    )
  })

  it.effect('gives nothing and writes nothing when the state already holds', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(5)

      expect(yield* resume).toEqual(Option.none())
      expect(journal.entries).toEqual(['lock assignment', 'lock attempt'])
    }).pipe(
      Effect.provide(
        Layer.merge(
          LearnerPathFixtures.lockableAccess(journal),
          storedAttempt(journal, Option.some(AttemptFixtures.inProgress)),
        ),
      ),
    )
  })
})
