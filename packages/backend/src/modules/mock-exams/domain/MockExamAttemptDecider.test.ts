import { describe, expect, it } from '@effect/vitest'
import {
  submittedAttempt,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Result } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { MockExamAttempt } from './MockExamAttempt.js'
import * as MockExamAttemptDecider from './MockExamAttemptDecider.js'
import { AttemptExpired, MockExamAttemptNotInProgress } from './MockExamErrors.js'

const beforeDeadline = AttemptFixtures.minutesIn(5)
const afterDeadline = AttemptFixtures.minutesIn(11)

const notInProgress = Result.fail(new MockExamAttemptNotInProgress())
const expired = Result.fail(new AttemptExpired())
const nothing = Result.succeed([])

const happens = (event: MockExamAttemptDecider.AttemptEvent) => Result.succeed([event])

const finishedSubmitted = happens(
  MockExamAttemptDecider.AttemptEvent.cases.AttemptFinished.make({
    finishedAt: beforeDeadline,
    endReason: submittedAttempt,
  }),
)

const finishedByTime = happens(
  MockExamAttemptDecider.AttemptEvent.cases.AttemptFinished.make({
    finishedAt: AttemptFixtures.minutesIn(10),
    endReason: timeExpiredAttempt,
  }),
)

const paused = happens(
  MockExamAttemptDecider.AttemptEvent.cases.AttemptPaused.make({ pausedAt: beforeDeadline }),
)

const resumed = happens(
  MockExamAttemptDecider.AttemptEvent.cases.AttemptResumed.make({ resumedAt: beforeDeadline }),
)

const gaveUp = happens(
  MockExamAttemptDecider.AttemptEvent.cases.AttemptAbandoned.make({ abandonedAt: beforeDeadline }),
)

const table = [
  {
    state: 'in progress',
    attempt: AttemptFixtures.inProgress,
    at: beforeDeadline,
    Pause: paused,
    Resume: nothing,
    Submit: finishedSubmitted,
    Expire: nothing,
    Abandon: gaveUp,
  },
  {
    state: 'in progress and due',
    attempt: AttemptFixtures.inProgress,
    at: afterDeadline,
    Pause: expired,
    Resume: expired,
    Submit: finishedByTime,
    Expire: finishedByTime,
    Abandon: expired,
  },
  {
    state: 'paused',
    attempt: AttemptFixtures.pausedAt(2),
    at: beforeDeadline,
    Pause: nothing,
    Resume: resumed,
    Submit: finishedSubmitted,
    Expire: nothing,
    Abandon: gaveUp,
  },
  {
    state: 'finished',
    attempt: AttemptFixtures.finished,
    at: beforeDeadline,
    Pause: notInProgress,
    Resume: notInProgress,
    Submit: nothing,
    Expire: nothing,
    Abandon: notInProgress,
  },
  {
    state: 'abandoned',
    attempt: AttemptFixtures.abandoned,
    at: beforeDeadline,
    Pause: notInProgress,
    Resume: notInProgress,
    Submit: notInProgress,
    Expire: nothing,
    Abandon: nothing,
  },
]

const commands = ['Pause', 'Resume', 'Submit', 'Expire', 'Abandon'] as const

const cases = table.flatMap(row =>
  commands.map(command => ({ ...row, command, expected: row[command] })),
)

describe('MockExamAttemptDecider', () => {
  it.effect.each(cases)('$command of an attempt $state', ({ attempt, at, command, expected }) =>
    Effect.gen(function* () {
      const decision = yield* Effect.result(
        MockExamAttemptDecider.decide(
          attempt,
          MockExamAttemptDecider.AttemptCommand.cases[command].make({ at }),
        ),
      )

      expect(decision).toEqual(expected)
    }),
  )

  it('records the pause that a resume closes', () => {
    const next = MockExamAttemptDecider.evolve(
      AttemptFixtures.pausedAt(2),
      MockExamAttemptDecider.AttemptEvent.cases.AttemptResumed.make({
        resumedAt: AttemptFixtures.minutesIn(5),
      }),
    )

    expect(next).toEqual({
      ...AttemptFixtures.inProgress,
      closedPauses: [
        { pausedAt: AttemptFixtures.minutesIn(2), endedAt: AttemptFixtures.minutesIn(5) },
      ],
    })
  })

  it.each([
    MockExamAttemptDecider.AttemptEvent.cases.AttemptResumed.make({
      resumedAt: AttemptFixtures.minutesIn(1),
    }),
    MockExamAttemptDecider.AttemptEvent.cases.AttemptFinished.make({
      finishedAt: AttemptFixtures.minutesIn(1),
      endReason: submittedAttempt,
    }),
    MockExamAttemptDecider.AttemptEvent.cases.AttemptAbandoned.make({
      abandonedAt: AttemptFixtures.minutesIn(1),
    }),
  ])('never closes a pause before it opened on $_tag from a slower clock', event => {
    const next = MockExamAttemptDecider.evolve(AttemptFixtures.pausedAt(2), event)

    expect(next.closedPauses).toEqual([
      { pausedAt: AttemptFixtures.minutesIn(2), endedAt: AttemptFixtures.minutesIn(2) },
    ])
    expect(MockExamAttempt.guards.Paused(next)).toBe(false)
  })
})
