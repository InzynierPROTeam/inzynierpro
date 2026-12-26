import { expect, it, test } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { DateTime, Schema } from 'effect'

import * as XpPeriodPolicy from './XpPeriodPolicy.js'

const examSessionId = Schema.decodeSync(ExamSessionId)('90000000-0000-7000-8000-000000000002')

test.each([
  { at: '2026-11-01T22:59:59Z', day: '2026-11-01', week: '2026-10-26', month: '2026-11-01' },
  { at: '2026-11-01T23:00:00Z', day: '2026-11-02', week: '2026-11-02', month: '2026-11-01' },
  { at: '2026-03-31T22:00:00Z', day: '2026-04-01', week: '2026-03-30', month: '2026-04-01' },
  { at: '2026-12-31T23:00:00Z', day: '2027-01-01', week: '2026-12-28', month: '2027-01-01' },
])('XP at $at uses the Warsaw day and calendar periods', ({ at, day, week, month }) => {
  const awardedAt = DateTime.makeUnsafe(at)
  expect(XpPeriodPolicy.xpStudyDate(awardedAt)).toBe(day)
  expect(XpPeriodPolicy.xpPeriodsOf({ awardedAt, examSessionId })).toEqual([
    { kind: 'week', key: week },
    { kind: 'month', key: month },
    { kind: 'exam_session', key: examSessionId },
    { kind: 'all_time', key: 'all' },
  ])
})

test('reads the week and the month before over a change of clocks and of year', () => {
  expect(
    XpPeriodPolicy.previousWeeklyXpPeriodOf(DateTime.makeUnsafe('2026-03-29T22:30:00Z')).key,
  ).toBe('2026-03-23')
  expect(
    XpPeriodPolicy.previousMonthlyXpPeriodOf(DateTime.makeUnsafe('2026-12-31T23:00:00Z')).key,
  ).toBe('2026-12-01')
})

const Amounts = Schema.Array(
  Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 1000 })),
).check(Schema.isMaxLength(20))

it.prop('adds every award to one total of each kind', [Amounts], ([amounts]) => {
  const awardedAt = DateTime.makeUnsafe('2026-11-02T12:00:00Z')

  const totals = XpPeriodPolicy.xpPeriodTotalsOf(
    amounts.map(amount => ({ amount: LearningXp.make(amount), awardedAt, examSessionId })),
  )

  const sum = amounts.reduce((total, amount) => total + amount, 0)

  expect(totals.map(({ total }) => total)).toEqual(amounts.length === 0 ? [] : [sum, sum, sum, sum])
})
