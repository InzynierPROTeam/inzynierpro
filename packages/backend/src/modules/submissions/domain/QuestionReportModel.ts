import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  QuestionReportComment,
  QuestionReportId,
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  ClientVersion,
  EditorReply,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { type Option, Schema } from 'effect'
import { QuestionContentRevision } from '~backend/modules/learning-content/domain/QuestionContentRevisionModel.js'

export const NewQuestionReport = Schema.Struct({
  target: QuestionContentRevision,
  kind: QuestionReportKind,
  comment: Schema.Option(QuestionReportComment),
  location: QuestionReportLocation,
  locationId: Schema.Option(Uuid),
  clientVersion: ClientVersion,
})

export type NewQuestionReport = typeof NewQuestionReport.Type

export const QuestionReport = Schema.Struct({
  id: QuestionReportId,
  qualificationPathId: QualificationPathId,
  target: QuestionContentRevision,
  kind: QuestionReportKind,
  comment: Schema.Option(QuestionReportComment),
  location: QuestionReportLocation,
  status: SubmissionStatus,
  editorReply: Schema.Option(EditorReply),
  createdAt: DateTimeUtc,
})

export type QuestionReport = typeof QuestionReport.Type

export type ReportedQuestionReport = {
  readonly report: QuestionReport
  readonly questionText: Option.Option<string>
}
