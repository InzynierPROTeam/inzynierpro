import {
  type ExamFeedbackStep,
  examFeedbackStepValues,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Option } from 'effect'
import { describe, expect, test } from 'vitest'

import * as ExamFeedbackPolicy from './ExamFeedbackPolicy.js'
import type { ExamFeedbackDates } from './ExamFeedbackPolicy.js'

const at = (iso: string) => DateTime.makeUnsafe(iso)

const writtenOnly: ExamFeedbackDates = {
  writtenAt: at('2026-11-20T08:00:00.000+01:00'),
  oralExamDate: Option.none(),
  oralPlanningAt: at('2026-12-04T00:00:00.000+01:00'),
}

describe('exam parts after the exam', () => {
  test('the written part counts from the written exam day with no end', () => {
    const afterExam = (now: string) =>
      ExamFeedbackPolicy.examPartsAfterExam('written', writtenOnly, at(now))

    expect(afterExam('2026-11-19T23:59:00.000+01:00')).toEqual([])
    expect(afterExam('2026-11-20T00:00:00.000+01:00')).toEqual(['written'])
    expect(afterExam('2027-11-20T12:00:00.000+01:00')).toEqual(['written'])
  })

  test('the oral part counts from the personal oral date', () => {
    const dates: ExamFeedbackDates = {
      ...writtenOnly,
      oralExamDate: Option.some(at('2026-12-10T00:00:00.000+01:00')),
      oralPlanningAt: at('2026-12-31T00:00:00.000+01:00'),
    }

    const afterExam = (now: string) => ExamFeedbackPolicy.examPartsAfterExam('oral', dates, at(now))

    expect(afterExam('2026-12-09T12:00:00.000+01:00')).toEqual([])
    expect(afterExam('2026-12-10T12:00:00.000+01:00')).toEqual(['oral'])
  })

  test('without a personal oral date the oral part counts from the day after the approximate oral date', () => {
    const afterExam = (now: string) =>
      ExamFeedbackPolicy.examPartsAfterExam('oral', writtenOnly, at(now))

    expect(afterExam('2026-12-04T23:59:00.000+01:00')).toEqual([])
    expect(afterExam('2026-12-05T00:00:00.000+01:00')).toEqual(['oral'])
  })

  test('only the parts of the exam access scope count', () => {
    const dates: ExamFeedbackDates = {
      ...writtenOnly,
      oralExamDate: Option.some(at('2026-11-25T00:00:00.000+01:00')),
    }

    const now = at('2026-11-26T12:00:00.000+01:00')

    expect(ExamFeedbackPolicy.examPartsAfterExam('both', dates, now)).toEqual(['written', 'oral'])
    expect(ExamFeedbackPolicy.examPartsAfterExam('written', dates, now)).toEqual(['written'])
    expect(ExamFeedbackPolicy.examPartsAfterExam('oral', dates, now)).toEqual(['oral'])
  })
})

describe('exam feedback steps', () => {
  test('follow each other and end with the last one', () => {
    const [first, ...later] = examFeedbackStepValues

    expect(
      later.reduce<ExamFeedbackStep>(step => ExamFeedbackPolicy.examFeedbackStepAfter(step), first),
    ).toBe(later.at(-1))
    expect(examFeedbackStepValues.filter(ExamFeedbackPolicy.isLastExamFeedbackStep)).toEqual([
      later.at(-1),
    ])
  })
})
