import { describe, expect, it } from '@effect/vitest'
import {
  submittedAttempt,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect, Result, Schema } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as AttemptClockPolicy from './AttemptClockPolicy.js'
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

const Command = Schema.Literals(commands)

const Steps = Schema.Array(
  Schema.Struct({
    command: Command,
    minutesLater: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 6 })),
  }),
)

const decideAt = (attempt: MockExamAttempt, command: typeof Command.Type, at: DateTime.Utc) =>
  MockExamAttemptDecider.decide(
    attempt,
    MockExamAttemptDecider.AttemptCommand.cases[command].make({ at }),
  )

const replay = Effect.fnUntraced(function* (steps: typeof Steps.Type) {
  let attempt: MockExamAttempt = AttemptFixtures.inProgress
  let at = AttemptFixtures.startedAt
  const events: Array<MockExamAttemptDecider.AttemptEvent> = []

  for (const { command, minutesLater } of steps) {
    at = DateTime.add(at, { minutes: minutesLater })

    const decided: ReadonlyArray<MockExamAttemptDecider.AttemptEvent> = yield* decideAt(
      attempt,
      command,
      at,
    ).pipe(Effect.orElseSucceed(() => []))

    events.push(...decided)
    attempt = decided.reduce(MockExamAttemptDecider.evolve, attempt)
  }

  return { attempt, at, events }
})

const isOver = MockExamAttempt.isAnyOf(['Finished', 'Abandoned'])

const pausedFromMinuteTwoTo = (minutes: number) => ({
  ...AttemptFixtures.attemptFields,
  closedPauses: [
    { pausedAt: AttemptFixtures.minutesIn(2), endedAt: AttemptFixtures.minutesIn(minutes) },
  ],
})

const goldenHistories = [
  {
    history: 'paused, resumed and submitted',
    steps: [
      { command: 'Pause', minutesLater: 2 },
      { command: 'Resume', minutesLater: 3 },
      { command: 'Submit', minutesLater: 2 },
    ],
    outcome: MockExamAttempt.cases.Finished.make({
      ...pausedFromMinuteTwoTo(5),
      finishedAt: AttemptFixtures.minutesIn(7),
      endReason: submittedAttempt,
    }),
    activeSeconds: 240,
    pauses: { pauseCount: 1, pauseSeconds: 180 },
  },
  {
    history: 'paused, resumed and left until the moved deadline',
    steps: [
      { command: 'Pause', minutesLater: 2 },
      { command: 'Resume', minutesLater: 3 },
      { command: 'Expire', minutesLater: 9 },
    ],
    outcome: MockExamAttempt.cases.Finished.make({
      ...pausedFromMinuteTwoTo(5),
      finishedAt: AttemptFixtures.minutesIn(13),
      endReason: timeExpiredAttempt,
    }),
    activeSeconds: 600,
    pauses: { pauseCount: 1, pauseSeconds: 180 },
  },
  {
    history: 'paused and given up much later',
    steps: [
      { command: 'Pause', minutesLater: 2 },
      { command: 'Expire', minutesLater: 9 },
      { command: 'Abandon', minutesLater: 9 },
    ],
    outcome: MockExamAttempt.cases.Abandoned.make({
      ...pausedFromMinuteTwoTo(20),
      abandonedAt: AttemptFixtures.minutesIn(20),
    }),
    activeSeconds: null,
    pauses: { pauseCount: 1, pauseSeconds: 1080 },
  },
] as const

describe('MockExamAttemptDecider', () => {
  it.effect.each(goldenHistories)(
    'ends an attempt $history as it always did',
    ({ steps, outcome, activeSeconds, pauses }) =>
      Effect.gen(function* () {
        const { attempt } = yield* replay(steps)

        expect(attempt).toEqual(outcome)
        expect(AttemptClockPolicy.pausesOf(attempt)).toEqual(pauses)
        expect(
          MockExamAttempt.guards.Finished(attempt)
            ? AttemptClockPolicy.activeSecondsOf(attempt)
            : null,
        ).toBe(activeSeconds)
      }),
  )

  it.effect.prop(
    'ends at most once, within its time, and replays to the same state from its events',
    [Steps],
    ([steps]) =>
      Effect.gen(function* () {
        const { attempt, events } = yield* replay(steps)

        const ends = events.filter(
          MockExamAttemptDecider.AttemptEvent.isAnyOf(['AttemptFinished', 'AttemptAbandoned']),
        )

        expect(ends).toHaveLength(isOver(attempt) ? 1 : 0)
        expect(events.indexOf(ends[0]!)).toBe(isOver(attempt) ? events.length - 1 : -1)
        expect(
          events.reduce<MockExamAttempt>(MockExamAttemptDecider.evolve, AttemptFixtures.inProgress),
        ).toEqual(attempt)
        expect(
          attempt.closedPauses.every(({ pausedAt, endedAt }) =>
            DateTime.isLessThanOrEqualTo(pausedAt, endedAt),
          ),
        ).toBe(true)

        if (MockExamAttempt.guards.Finished(attempt)) {
          expect(AttemptClockPolicy.activeSecondsOf(attempt)).toBeGreaterThanOrEqual(0)
          expect(AttemptClockPolicy.activeSecondsOf(attempt)).toBeLessThanOrEqual(600)
        }
      }),
  )

  it.effect.prop(
    'changes nothing once it is over, whatever is asked of it',
    [Steps, Command],
    ([steps, command]) =>
      Effect.gen(function* () {
        const { attempt, at } = yield* replay([...steps, { command: 'Submit', minutesLater: 0 }])

        const decided = yield* decideAt(attempt, command, at).pipe(Effect.orElseSucceed(() => []))

        expect(isOver(attempt)).toBe(true)
        expect(decided).toEqual([])
      }),
  )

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

  it.effect.each(['Resume', 'Submit', 'Abandon'] as const)(
    'never closes a pause before it opened on $0 from a slower clock',
    command =>
      Effect.gen(function* () {
        const attempt = AttemptFixtures.pausedAt(2)

        const events = yield* MockExamAttemptDecider.decide(
          attempt,
          MockExamAttemptDecider.AttemptCommand.cases[command].make({
            at: AttemptFixtures.minutesIn(1),
          }),
        )

        const next = events.reduce(MockExamAttemptDecider.evolve, attempt)

        expect(next.closedPauses).toEqual([
          { pausedAt: AttemptFixtures.minutesIn(2), endedAt: AttemptFixtures.minutesIn(2) },
        ])
        expect(MockExamAttempt.guards.Paused(next)).toBe(false)
      }),
  )
})
