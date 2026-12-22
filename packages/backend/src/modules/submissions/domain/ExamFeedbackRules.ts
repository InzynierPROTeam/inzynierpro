import {
  type ExamAccessScope,
  type ExamPart,
  examPartValues,
  includesExamPart,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import {
  type ExamFeedbackStep,
  examFeedbackStepValues,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { addWarsawDays, warsawStartOfDay } from '@inzpro/utils/date'
import { Array as Arr, DateTime, Option } from 'effect'

export type ExamFeedbackDates = {
  readonly writtenAt: DateTime.Utc
  readonly oralExamDate: Option.Option<DateTime.Utc>
  readonly oralPlanningAt: DateTime.Utc
}

const firstDayAfterOralExam = (dates: ExamFeedbackDates): DateTime.Utc =>
  Option.match(dates.oralExamDate, {
    onSome: warsawStartOfDay,
    onNone: () => addWarsawDays(warsawStartOfDay(dates.oralPlanningAt), 1),
  })

const firstDayAfterExam = (part: ExamPart, dates: ExamFeedbackDates): DateTime.Utc =>
  part === writtenExamAccess ? warsawStartOfDay(dates.writtenAt) : firstDayAfterOralExam(dates)

export const examPartsAfterExam = (
  accessScope: ExamAccessScope,
  dates: ExamFeedbackDates,
  now: DateTime.Utc,
): ReadonlyArray<ExamPart> =>
  examPartValues.filter(
    part =>
      includesExamPart(accessScope, part) &&
      !DateTime.isLessThan(warsawStartOfDay(now), firstDayAfterExam(part, dates)),
  )

export const isLastExamFeedbackStep = (step: ExamFeedbackStep) =>
  step === Arr.lastNonEmpty(examFeedbackStepValues)

export const examFeedbackStepAfter = (step: ExamFeedbackStep): ExamFeedbackStep =>
  examFeedbackStepValues[examFeedbackStepValues.indexOf(step) + 1] ?? examFeedbackStepValues[0]
