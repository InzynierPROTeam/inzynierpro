import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  RecalledQuestionNote,
  RecalledQuestionSetId,
  RecalledQuestionText,
  WordingCertainty,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { type Option, Schema } from 'effect'
import type { DistrictChamber } from '~backend/modules/qualifications/public.js'
import type { ExamSessionSummary } from '~backend/modules/qualifications/public.js'

export const RecalledQuestion = Schema.Struct({
  text: RecalledQuestionText,
  wordingCertainty: WordingCertainty,
  note: Schema.Option(RecalledQuestionNote),
})

export type RecalledQuestion = typeof RecalledQuestion.Type

export const RecalledQuestionSetContext = Schema.Struct({
  examSessionId: ExamSessionId,
  districtChamberId: Schema.Option(DistrictChamberId),
  examPart: ExamPart,
  examDate: Schema.Option(DateTimeUtc),
})

export type RecalledQuestionSetContext = typeof RecalledQuestionSetContext.Type

export const NewRecalledQuestionSet = Schema.Struct({
  submissionId: Uuid,
  context: RecalledQuestionSetContext,
  items: Schema.Array(RecalledQuestion),
})

export type NewRecalledQuestionSet = typeof NewRecalledQuestionSet.Type

export const RecalledQuestionSet = Schema.Struct({
  id: RecalledQuestionSetId,
  qualificationPathId: QualificationPathId,
  context: RecalledQuestionSetContext,
  items: Schema.Array(RecalledQuestion),
  status: SubmissionStatus,
  editorReply: Schema.Option(EditorReply),
  createdAt: DateTimeUtc,
})

export type RecalledQuestionSet = typeof RecalledQuestionSet.Type

export type ReportedRecalledQuestionSet = {
  readonly set: RecalledQuestionSet
  readonly examSession: ExamSessionSummary
  readonly districtChamber: Option.Option<DistrictChamber>
}
