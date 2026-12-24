import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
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
  resultExamFeedbackStep,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { addWarsawDays, warsawStartOfDay } from '@inzpro/utils/date'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import type { UserQualificationPath } from '~backend/modules/preparation/public.js'

import {
  type ExamFeedback,
  type ExamFeedbackRecord,
  unansweredExamFeedback,
} from './ExamFeedback.js'
import { ExamFeedbackSessionNotCurrent } from './SubmissionErrors.js'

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

export const examFeedbackOf = (
  { accessScope, goal }: UserQualificationPath,
  examPart: ExamPart,
  record: Option.Option<ExamFeedbackRecord>,
  now: DateTime.Utc,
): ExamFeedback => ({
  examPart,
  examSession: { id: goal.examSessionId, name: goal.sessionName },
  isAfterExam: examPartsAfterExam(
    accessScope,
    {
      writtenAt: goal.writtenAt,
      oralExamDate: goal.oralExamDate,
      oralPlanningAt: goal.oralPlanningAt,
    },
    now,
  ).includes(examPart),
  isDismissed: Option.exists(record, found => found.isDismissed),
  isCompleted: Option.exists(record, found => found.isCompleted),
  nextStep: Option.match(record, {
    onNone: () => resultExamFeedbackStep,
    onSome: found => found.nextStep,
  }),
  answers: Option.match(record, {
    onNone: () => unansweredExamFeedback,
    onSome: found => found.answers,
  }),
})

export const requireCurrentExamSession = Effect.fnUntraced(function* (
  { goal }: UserQualificationPath,
  examSessionId: ExamSessionId,
) {
  if (goal.examSessionId !== examSessionId) {
    return yield* new ExamFeedbackSessionNotCurrent()
  }
})
