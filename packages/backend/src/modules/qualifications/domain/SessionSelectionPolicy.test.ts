import { describe, expect, it } from '@effect/vitest'
import {
  oralExamAccess,
  bothExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { DateTime } from 'effect'

import * as SessionSelectionPolicy from './SessionSelectionPolicy.js'

const utc = (value: string) => DateTime.makeUnsafe(value)

describe('SessionSelectionPolicy', () => {
  it.each([
    [writtenExamAccess, 'written'],
    [bothExamAccess, 'written'],
    [oralExamAccess, 'oral'],
  ] as const)('takes the first exam of the %s scope from the %s date', (accessScope, firstExam) => {
    expect(
      SessionSelectionPolicy.selectionCriteria(accessScope, utc('2026-11-13T12:00:00.000Z'))
        .firstExam,
    ).toBe(firstExam)
  })

  it.each([
    ['2026-11-13T12:00:00.000Z', '2026-11-12T23:00:00.000Z'],
    ['2026-11-13T23:30:00.000Z', '2026-11-13T23:00:00.000Z'],
    ['2026-03-29T12:00:00.000Z', '2026-03-28T23:00:00.000Z'],
    ['2026-10-25T23:30:00.000Z', '2026-10-25T23:00:00.000Z'],
  ])('at %s counts an exam from the start of the Warsaw day, %s', (now, startOfDay) => {
    expect(SessionSelectionPolicy.selectionCriteria(writtenExamAccess, utc(now))).toEqual({
      firstExam: 'written',
      selectionClosesAfter: utc(now),
      firstExamNotBefore: utc(startOfDay),
    })
  })
})
