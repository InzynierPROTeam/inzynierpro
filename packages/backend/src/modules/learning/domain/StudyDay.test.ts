import { describe, expect, it } from '@effect/vitest'
import { DateTime, Schema } from 'effect'

import { studyDayOf, studyMomentAt } from './StudyDay.js'

const instant = (iso: string) => DateTime.makeUnsafe(iso)

const days = [
  ['just before Warsaw midnight', '2027-01-14T22:59:59.999Z', '2027-01-13T23:00:00.000Z'],
  ['at Warsaw midnight', '2027-01-14T23:00:00.000Z', '2027-01-14T23:00:00.000Z'],
  ['on the day the clocks go forward', '2027-03-28T12:00:00.000Z', '2027-03-27T23:00:00.000Z'],
  ['on the day the clocks go back', '2027-10-31T12:00:00.000Z', '2027-10-30T22:00:00.000Z'],
] as const

describe('StudyDay', () => {
  it.each(days)('starts at Warsaw midnight %s', (_, at, start) => {
    expect(studyDayOf(instant(at)).start).toEqual(instant(start))
  })

  it('ends at the next Warsaw midnight, also on a day of 23 hours', () => {
    expect(studyDayOf(instant('2027-03-28T12:00:00.000Z')).end).toEqual(
      instant('2027-03-28T22:00:00.000Z'),
    )
  })

  it('keeps the moment next to its study day', () => {
    const at = instant('2027-01-14T12:00:00.000Z')

    expect(studyMomentAt(at)).toEqual({ at, today: studyDayOf(at) })
  })

  it.prop(
    'holds every moment between its start and its end',
    [
      Schema.Int.check(
        Schema.isBetween({
          minimum: DateTime.toEpochMillis(instant('2026-01-01T00:00:00.000Z')),
          maximum: DateTime.toEpochMillis(instant('2035-01-01T00:00:00.000Z')),
        }),
      ),
    ],
    ([millis]) => {
      const at = DateTime.makeUnsafe(millis)
      const { start, end } = studyDayOf(at)

      expect(DateTime.isLessThanOrEqualTo(start, at)).toBe(true)
      expect(DateTime.isGreaterThan(end, at)).toBe(true)
      expect(studyDayOf(end).start).toEqual(end)
    },
  )
})
