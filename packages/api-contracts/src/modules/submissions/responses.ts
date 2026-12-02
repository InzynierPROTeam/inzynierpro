import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  QuestionReportComment,
  QuestionReportId,
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  EditorReply,
  questionReportSubmission,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

// CONTRACT: `text` is null when the question has no text of its own, such as an oral question made only of images or tables.
const questionText = Schema.NullOr(Schema.NonEmptyString)

export const ReportedQuestion = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal(writtenQuestionRevision),
    revisionId: QuestionRevisionId,
    text: questionText,
  }),
  Schema.Struct({
    kind: Schema.Literal(oralQuestionRevision),
    revisionId: OralRevisionId,
    text: questionText,
  }),
  Schema.Struct({
    kind: Schema.Literal(knowledgeCheckRevision),
    revisionId: OralKnowledgeCheckRevisionId,
    text: questionText,
  }),
])

export type ReportedQuestion = typeof ReportedQuestion.Type

export const QuestionReportSubmission = Schema.Struct({
  type: Schema.Literal(questionReportSubmission),
  id: QuestionReportId,
  qualificationPathId: QualificationPathId,
  kind: QuestionReportKind,
  question: ReportedQuestion,
  comment: Schema.NullOr(QuestionReportComment),
  location: QuestionReportLocation,
  status: SubmissionStatus,
  editorReply: Schema.NullOr(EditorReply),
  createdAt: UtcIsoDateTime,
})

export type QuestionReportSubmission = typeof QuestionReportSubmission.Type

export const MySubmission = QuestionReportSubmission

export type MySubmission = typeof MySubmission.Type

export const MySubmissionsResponse = CursorPaginatedResponse(MySubmission)

export type MySubmissionsResponse = typeof MySubmissionsResponse.Type
