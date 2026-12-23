import { describe, expect, it } from '@effect/vitest'
import { DateTime, Schema } from 'effect'

import { studyDayColumn } from './StudyDayColumn.js'

const days = [
  ['2027-01-14', '2027-01-13T23:00:00.000Z'],
  ['2027-03-28', '2027-03-27T23:00:00.000Z'],
  ['2027-03-29', '2027-03-28T22:00:00.000Z'],
] as const

describe('StudyDayColumn', () => {
  it.each(days)('reads the date %s as its Warsaw midnight and writes it back', (date, start) => {
    const studyDay = Schema.decodeSync(studyDayColumn)(date)

    expect(studyDay).toEqual(DateTime.makeUnsafe(start))
    expect(Schema.encodeSync(studyDayColumn)(studyDay)).toBe(date)
  })
})
