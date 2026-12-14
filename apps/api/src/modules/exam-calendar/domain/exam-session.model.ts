import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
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

export const NewCalendarSession = Schema.Struct({
  name: Schema.NonEmptyString,
  writtenAt: DateTimeUtc,
  isConfirmed: Schema.Boolean,
  generalChamberId: GeneralChamberId,
  oralPlanningAt: DateTimeUtc,
  selectionClosesAt: DateTimeUtc,
})

export type NewCalendarSession = typeof NewCalendarSession.Type
