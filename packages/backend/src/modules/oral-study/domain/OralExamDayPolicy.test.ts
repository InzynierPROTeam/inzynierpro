import { describe, expect, it } from '@effect/vitest'
import { DateTime, Option } from 'effect'

import * as OralExamDayPolicy from './OralExamDayPolicy.js'

const planningAt = DateTime.makeUnsafe('2027-03-01T09:00:00.000Z')

const examDate = DateTime.makeUnsafe('2027-03-09T09:00:00.000Z')

describe('OralExamDayPolicy', () => {
  it.each([
    ['the announced oral exam date', Option.some(examDate), examDate],
    ['the planning date until one is announced', Option.none(), planningAt],
  ])('plans towards %s', (_, oralExamDate, examAt) => {
    expect(OralExamDayPolicy.oralExamAt({ oralExamDate, oralPlanningAt: planningAt })).toEqual(
      examAt,
    )
  })
})
