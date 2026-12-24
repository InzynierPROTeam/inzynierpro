import { describe, expect, it } from '@effect/vitest'
import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Option, Schema } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'

import type { StreakRecord } from './Streak.js'
import * as StreakPolicy from './StreakPolicy.js'

const day = (date: string) => studyDayOf(DateTime.makeUnsafe(`${date}T12:00:00.000Z`)).start

const daysFrom = (date: string, length: number) =>
  Array.from(
    { length },
    (_, index) =>
      studyDayOf(DateTime.add(DateTime.makeUnsafe(`${date}T12:00:00.000Z`), { hours: 24 * index }))
        .start,
  )

const answers = (count: number) => DailyAnswerCount.make(count)

const bridges = (count: number) => BridgeCount.make(count)

const record = (current: number, longest: number, date: string): StreakRecord => ({
  currentStreak: StreakLength.make(current),
  longestStreak: StreakLength.make(longest),
  lastQualifyingDay: day(date),
})

const lengthsOf = (
  qualifying: ReadonlyArray<DateTime.Utc>,
  bridged: ReadonlyArray<DateTime.Utc> = [],
) =>
  Option.map(
    StreakPolicy.streakRecordOf(qualifying, bridged),
    ({ currentStreak, longestStreak }) => [currentStreak, longestStreak],
  )

describe('StreakPolicy', () => {
  it.each([
    [4, false],
    [5, true],
    [12, true],
  ])('a day of %i answers qualifies: %s', (count, qualifies) => {
    expect(StreakPolicy.qualifiesStudyDay(answers(count))).toBe(qualifies)
  })

  it.each([
    { history: 'no qualifying day', qualifying: [], bridged: [], lengths: Option.none() },
    {
      history: 'consecutive days',
      qualifying: daysFrom('2026-11-11', 3),
      bridged: [],
      lengths: Option.some([3, 3]),
    },
    {
      history: 'a missed day, which keeps the longest run',
      qualifying: [...daysFrom('2026-11-06', 3), ...daysFrom('2026-11-10', 2)],
      bridged: [],
      lengths: Option.some([2, 3]),
    },
    {
      history: 'a bridged day, which keeps the run without lengthening it',
      qualifying: [...daysFrom('2026-11-10', 2), day('2026-11-13')],
      bridged: [day('2026-11-12')],
      lengths: Option.some([3, 3]),
    },
    {
      history: 'a day bridged and later qualified, counted once',
      qualifying: daysFrom('2026-11-10', 3),
      bridged: [day('2026-11-11')],
      lengths: Option.some([3, 3]),
    },
    {
      history: 'the change to summer time',
      qualifying: daysFrom('2026-03-28', 3),
      bridged: [],
      lengths: Option.some([3, 3]),
    },
    {
      history: 'the change to winter time',
      qualifying: daysFrom('2026-10-24', 3),
      bridged: [],
      lengths: Option.some([3, 3]),
    },
    {
      history: 'a new year',
      qualifying: daysFrom('2026-12-31', 2),
      bridged: [],
      lengths: Option.some([2, 2]),
    },
  ])('stores the streak of $history', ({ qualifying, bridged, lengths }) => {
    expect(lengthsOf(qualifying, bridged)).toEqual(lengths)
  })

  const RunLength = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 40 }))

  it.prop(
    'keeps the last run as current and the longer one as longest, in any order',
    [RunLength, RunLength],
    ([first, second]) => {
      const earlier = daysFrom('2026-01-01', first)
      const later = daysFrom('2026-03-01', second)

      expect(lengthsOf([...later, ...earlier])).toEqual(
        Option.some([second, Math.max(first, second)]),
      )
    },
  )

  it.each([
    {
      name: 'every missed day when enough bridges are held',
      from: '2026-11-10',
      held: 2,
      missed: Option.some([day('2026-11-11'), day('2026-11-12')]),
    },
    { name: 'nothing when the gap is longer', from: '2026-11-10', held: 1, missed: Option.none() },
    { name: 'no day after yesterday', from: '2026-11-12', held: 0, missed: Option.some([]) },
  ])('covers $name', ({ from, held, missed }) => {
    expect(StreakPolicy.coveredMissedDays(day(from), day('2026-11-13'), bridges(held))).toEqual(
      missed,
    )
  })

  it.each([
    [7, '2026-11-13', true],
    [14, '2026-11-13', true],
    [8, '2026-11-13', false],
    [7, '2026-11-14', false],
  ])('a streak of %i ending %s reaches a milestone on 13 November: %s', (length, date, reaches) => {
    expect(StreakPolicy.reachesStreakMilestone(record(length, 20, date), day('2026-11-13'))).toBe(
      reaches,
    )
  })

  it('groups answers by their Warsaw study day, oldest first', () => {
    const lateEvening = DateTime.makeUnsafe('2026-11-13T22:30:00.000Z')
    const afterMidnight = DateTime.makeUnsafe('2026-11-13T23:30:00.000Z')

    expect(
      StreakPolicy.studyDaysOf([
        { answeredAt: afterMidnight },
        { answeredAt: lateEvening },
        { answeredAt: afterMidnight },
      ]),
    ).toEqual([
      { answeredAt: lateEvening, answerCount: 1 },
      { answeredAt: afterMidnight, answerCount: 2 },
    ])
    expect(StreakPolicy.studyDaysOf([])).toEqual([])
  })

  const now = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')

  it.each([
    { state: 'no qualifying day', last: null, held: 0, current: 0, qualifies: false, pending: 0 },
    {
      state: 'today qualified',
      last: '2026-11-13',
      held: 0,
      current: 4,
      qualifies: true,
      pending: 0,
    },
    { state: 'yesterday', last: '2026-11-12', held: 0, current: 4, qualifies: false, pending: 0 },
    {
      state: 'a missed day',
      last: '2026-11-11',
      held: 0,
      current: 0,
      qualifies: false,
      pending: 0,
    },
    {
      state: 'a day one bridge covers',
      last: '2026-11-11',
      held: 1,
      current: 4,
      qualifies: false,
      pending: 1,
    },
    {
      state: 'a gap too long',
      last: '2026-11-10',
      held: 1,
      current: 0,
      qualifies: false,
      pending: 0,
    },
  ])('shows the streak after $state', ({ last, held, current, qualifies, pending }) => {
    expect(
      StreakPolicy.streakOf(
        {
          record: Option.map(Option.fromNullOr(last), date => record(4, 6, date)),
          todayAnswerCount: answers(3),
          bridgeCount: bridges(held),
        },
        now,
      ),
    ).toEqual({
      currentStreak: current,
      longestStreak: last === null ? 0 : 6,
      todayAnswerCount: 3,
      dailyAnswerThreshold: 5,
      todayQualifies: qualifies,
      bridgeCount: held,
      bridgeLimit: 5,
      pendingBridgeCount: pending,
    })
  })
})
