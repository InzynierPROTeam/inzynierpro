import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  AppReportCategory,
  AppReportId,
  AppReportPageUrl,
  AppReportText,
} from '@inzpro/domain/modules/submissions/app-report'
import { ExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import {
  QuestionReportComment,
  QuestionReportId,
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'
import { LearningRewards } from '~api-contracts/modules/learning-xp/responses.js'
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

import { ExamFeedbackAnswers, RecalledQuestion } from './requests.js'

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

export const RecalledQuestionSetSubmission = Schema.Struct({
  type: Schema.Literal(recalledQuestionSetSubmission),
  id: RecalledQuestionSetId,
  qualificationPathId: QualificationPathId,
  examSession: Schema.Struct({ id: ExamSessionId, name: Schema.NonEmptyString }),
  districtChamber: Schema.NullOr(
    Schema.Struct({ id: DistrictChamberId, name: Schema.NonEmptyString }),
  ),
  examPart: ExamPart,
  examDate: Schema.NullOr(UtcIsoDateTime),
  items: Schema.Array(RecalledQuestion),
  status: SubmissionStatus,
  editorReply: Schema.NullOr(EditorReply),
  createdAt: UtcIsoDateTime,
})

export type RecalledQuestionSetSubmission = typeof RecalledQuestionSetSubmission.Type

export const AppReportSubmission = Schema.Struct({
  type: Schema.Literal(appReportSubmission),
  id: AppReportId,
  category: AppReportCategory,
  text: AppReportText,
  pageUrl: AppReportPageUrl,
  status: SubmissionStatus,
  editorReply: Schema.NullOr(EditorReply),
  createdAt: UtcIsoDateTime,
})

export type AppReportSubmission = typeof AppReportSubmission.Type

export const MySubmission = Schema.Union([
  QuestionReportSubmission,
  RecalledQuestionSetSubmission,
  AppReportSubmission,
])

export type MySubmission = typeof MySubmission.Type

export const MySubmissionsResponse = CursorPaginatedResponse(MySubmission)

export type MySubmissionsResponse = typeof MySubmissionsResponse.Type

export const ExamFeedback = Schema.Struct({
  examPart: ExamPart,
  examSession: Schema.Struct({ id: ExamSessionId, name: Schema.NonEmptyString }),
  // CONTRACT: True from the start of the exam part's Warsaw calendar day, not only after the exam ends; false for an oral part whose date is still unknown.
  isAfterExam: Schema.Boolean,
  isDismissed: Schema.Boolean,
  isCompleted: Schema.Boolean,
  nextStep: ExamFeedbackStep,
  answers: ExamFeedbackAnswers,
})

export type ExamFeedback = typeof ExamFeedback.Type

export const SavedExamFeedback = Schema.Struct({ ...ExamFeedback.fields, rewards: LearningRewards })

export const PathExamFeedbackResponse = Schema.Struct({ parts: Schema.Array(ExamFeedback) })

export type PathExamFeedbackResponse = typeof PathExamFeedbackResponse.Type
