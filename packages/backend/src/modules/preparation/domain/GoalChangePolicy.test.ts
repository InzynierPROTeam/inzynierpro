import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Effect, Option, Schema } from 'effect'

import * as GoalChangePolicy from './GoalChangePolicy.js'
import { StaleExamGoal } from './PreparationErrors.js'

const session = ExamSessionId.make('0190a000-0000-7000-8000-000000000001')
const otherSession = ExamSessionId.make('0190a000-0000-7000-8000-000000000002')
const version = UserExamGoalVersion.make(3)
const oralDate = Option.some(DateTime.makeUnsafe('2027-06-10T09:00:00.000Z'))
const otherDate = Option.some(DateTime.makeUnsafe('2027-11-12T09:00:00.000Z'))

const goal = { version, examSessionId: session, oralExamDate: oralDate }

const decide = (
  examSessionId: ExamSessionId,
  oralExamDate: Option.Option<DateTime.Utc>,
  expectedVersion = version,
) => GoalChangePolicy.decideGoalChange(goal, { examSessionId, oralExamDate, expectedVersion })

describe('GoalChangePolicy', () => {
  it.effect('treats the current goal as already set, whatever version the caller saw', () =>
    Effect.gen(function* () {
      const stale = UserExamGoalVersion.make(1)

      expect(yield* decide(session, oralDate, stale)).toEqual(Option.none())
    }),
  )

  it.effect('refuses a change made against an older version', () =>
    Effect.gen(function* () {
      const stale = UserExamGoalVersion.make(2)

      expect(yield* Effect.flip(decide(session, otherDate, stale))).toEqual(new StaleExamGoal())
    }),
  )

  const moved = { version, examSessionId: otherSession, oralExamDate: Option.none() }
  const sent = UserExamGoalVersion.make(2)
  const before = { version: sent, examSessionId: session, oralExamDate: oralDate }

  const repeat = (
    oralExamDate: Option.Option<DateTime.Utc>,
    expectedVersion: UserExamGoalVersion,
    previous: typeof before,
    current: Parameters<typeof GoalChangePolicy.decideGoalChange>[0] = moved,
  ) =>
    GoalChangePolicy.decideGoalChange(
      current,
      { examSessionId: otherSession, oralExamDate, expectedVersion },
      Option.some(previous),
    )

  it.effect('treats a repeated move to a new session as already made', () =>
    Effect.gen(function* () {
      expect(yield* repeat(oralDate, sent, before)).toEqual(Option.none())
    }),
  )

  it.effect.each([
    { request: 'another date', date: otherDate, expected: sent, previous: before },
    {
      request: 'an older version',
      date: oralDate,
      expected: UserExamGoalVersion.make(1),
      previous: { ...before, version: UserExamGoalVersion.make(1) },
    },
    {
      request: 'the date cleared within the same session',
      date: oralDate,
      expected: sent,
      previous: { ...before, examSessionId: otherSession },
    },
  ])('refuses a stale change with $request', input =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(repeat(input.date, input.expected, input.previous))

      expect(refused).toEqual(new StaleExamGoal())
    }),
  )

  it.effect('refuses a stale date for a session that has its own date', () =>
    Effect.gen(function* () {
      const current = { ...moved, oralExamDate: otherDate }
      const refused = yield* Effect.flip(repeat(oralDate, sent, before, current))

      expect(refused).toEqual(new StaleExamGoal())
    }),
  )

  it.effect.each([
    { change: 'a new oral date', session, date: otherDate, stored: otherDate },
    { change: 'a cleared oral date', session, date: Option.none(), stored: Option.none() },
    {
      change: 'a new session that repeats the old oral date',
      session: otherSession,
      date: oralDate,
      stored: Option.none(),
    },
    {
      change: 'a new session with its own oral date',
      session: otherSession,
      date: otherDate,
      stored: otherDate,
    },
  ])('stores the next version for $change', input =>
    Effect.gen(function* () {
      expect(yield* decide(input.session, input.date)).toEqual(
        Option.some({
          version: UserExamGoalVersion.make(4),
          examSessionId: input.session,
          oralExamDate: input.stored,
          isNewSession: input.session !== session,
        }),
      )
    }),
  )

  it.effect.prop(
    'never keeps the oral date of the previous session',
    [Schema.DateTimeUtcFromMillis],
    ([date]) =>
      Effect.gen(function* () {
        const previous = Option.some(date)

        const decided = yield* GoalChangePolicy.decideGoalChange(
          { ...goal, oralExamDate: previous },
          { examSessionId: otherSession, oralExamDate: previous, expectedVersion: version },
        )

        expect(Option.map(decided, next => next.oralExamDate)).toEqual(Option.some(Option.none()))
      }),
  )
})
