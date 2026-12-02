import { DateTime, Option } from 'effect'
import { describe, expect, test } from 'vitest'

import { type ExamFeedbackDates, examPartsAfterExam } from './exam-feedback.rules.js'

const at = (iso: string) => DateTime.makeUnsafe(iso)

const writtenOnly: ExamFeedbackDates = {
  writtenAt: at('2026-11-20T08:00:00.000+01:00'),
  oralExamDate: Option.none(),
  oralWindowLastDay: Option.none(),
}

describe('exam parts after the exam', () => {
  test('the written part counts from the written exam day with no end', () => {
    const afterExam = (now: string) => examPartsAfterExam('written', writtenOnly, at(now))

    expect(afterExam('2026-11-19T23:59:00.000+01:00')).toEqual([])
    expect(afterExam('2026-11-20T00:00:00.000+01:00')).toEqual(['written'])
    expect(afterExam('2027-11-20T12:00:00.000+01:00')).toEqual(['written'])
  })

  test('the oral part counts from the personal oral date', () => {
    const dates: ExamFeedbackDates = {
      ...writtenOnly,
      oralExamDate: Option.some(at('2026-12-10T00:00:00.000+01:00')),
      oralWindowLastDay: Option.some(at('2026-12-31T00:00:00.000+01:00')),
    }

    const afterExam = (now: string) => examPartsAfterExam('oral', dates, at(now))

    expect(afterExam('2026-12-09T12:00:00.000+01:00')).toEqual([])
    expect(afterExam('2026-12-10T12:00:00.000+01:00')).toEqual(['oral'])
  })

  test('without a personal oral date the oral part counts after the oral window ends', () => {
    const dates: ExamFeedbackDates = {
      ...writtenOnly,
      oralWindowLastDay: Option.some(at('2026-12-07T00:00:00.000+01:00')),
    }

    const afterExam = (now: string) => examPartsAfterExam('oral', dates, at(now))

    expect(afterExam('2026-12-07T23:00:00.000+01:00')).toEqual([])
    expect(afterExam('2026-12-08T00:00:00.000+01:00')).toEqual(['oral'])
  })

  test('the oral part never counts without a personal date or an oral window', () => {
    expect(examPartsAfterExam('both', writtenOnly, at('2027-06-01T12:00:00.000+01:00'))).toEqual([
      'written',
    ])
  })

  test('only the parts of the exam access scope count', () => {
    const dates: ExamFeedbackDates = {
      ...writtenOnly,
      oralExamDate: Option.some(at('2026-11-25T00:00:00.000+01:00')),
    }

    const now = at('2026-11-26T12:00:00.000+01:00')

    expect(examPartsAfterExam('both', dates, now)).toEqual(['written', 'oral'])
    expect(examPartsAfterExam('written', dates, now)).toEqual(['written'])
    expect(examPartsAfterExam('oral', dates, now)).toEqual(['oral'])
  })
})
