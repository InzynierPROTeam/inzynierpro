import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const ExamSessionId = Uuid.pipe(Schema.brand('ExamSessionId'))

export type ExamSessionId = typeof ExamSessionId.Type

export const maxExamSessionNameLength = 200

export const closesSelectionAfterExams = (session: {
  readonly writtenAt: string
  readonly oralPlanningAt: string
  readonly selectionClosesAt: string
}) =>
  session.selectionClosesAt >= session.writtenAt &&
  session.selectionClosesAt >= session.oralPlanningAt
