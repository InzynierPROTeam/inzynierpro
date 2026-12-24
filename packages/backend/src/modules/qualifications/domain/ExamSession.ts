import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Schema } from 'effect'

export const ExamSessionSummary = Schema.Struct({
  id: ExamSessionId,
  name: Schema.NonEmptyString,
})

export type ExamSessionSummary = typeof ExamSessionSummary.Type

export const ExamSessionOption = Schema.Struct({
  id: ExamSessionId,
  name: Schema.NonEmptyString,
  writtenAt: DateTimeUtc,
  isConfirmed: Schema.Boolean,
})

export type ExamSessionOption = typeof ExamSessionOption.Type

export const writtenFirstExam = 'written'
export const oralFirstExam = 'oral'
export const firstExams = [writtenFirstExam, oralFirstExam] as const

export type FirstExam = (typeof firstExams)[number]
