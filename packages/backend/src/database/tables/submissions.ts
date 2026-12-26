import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  AppReportCategory,
  AppReportId,
  AppReportPageUrl,
  AppReportText,
} from '@inzpro/domain/modules/submissions/app-report'
import {
  DeclaredExamResult,
  ExamDifficulty,
  ExamFeedbackOpinion,
  ExamFeedbackStep,
  ExamFeedbackSuggestions,
  NpsScore,
  PlatformUsefulness,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import {
  QuestionReportComment,
  QuestionReportId,
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  RecalledQuestionNote,
  RecalledQuestionSetId,
  RecalledQuestionText,
  WordingCertainty,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  ClientVersion,
  EditorReply,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { RedactionField, WorkItemId, WorkSource } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/runtime/database/Table.js'

class QuestionReportRow extends Model.Class<QuestionReportRow>(
  'backend/database/QuestionReportRow',
)({
  id: Model.GeneratedByDb(QuestionReportId),
  userId: Model.FieldOption(UserId),
  qualificationPathId: QualificationPathId,
  questionRevisionId: Model.FieldOption(QuestionRevisionId),
  oralRevisionId: Model.FieldOption(OralRevisionId),
  knowledgeCheckRevisionId: Model.FieldOption(OralKnowledgeCheckRevisionId),
  targetRevisionId: Model.GeneratedByDb(Schema.OptionFromNullOr(Uuid)),
  kind: QuestionReportKind,
  comment: Model.FieldOption(QuestionReportComment),
  location: QuestionReportLocation,
  locationId: Model.FieldOption(Uuid),
  clientVersion: ClientVersion,
  status: SubmissionStatus,
  editorReply: Model.FieldOption(EditorReply),
  createdAt: DateTimeUtc,
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class RecalledQuestionSetRow extends Model.Class<RecalledQuestionSetRow>(
  'backend/database/RecalledQuestionSetRow',
)({
  id: Model.GeneratedByDb(RecalledQuestionSetId),
  userId: Model.FieldOption(UserId),
  submissionId: Uuid,
  qualificationPathId: QualificationPathId,
  examSessionId: ExamSessionId,
  districtChamberId: Model.FieldOption(DistrictChamberId),
  examPart: ExamPart,
  examDate: Model.FieldOption(DateTimeUtc),
  status: SubmissionStatus,
  editorReply: Model.FieldOption(EditorReply),
  createdAt: DateTimeUtc,
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class RecalledQuestionRow extends Model.Class<RecalledQuestionRow>(
  'backend/database/RecalledQuestionRow',
)({
  recalledQuestionSetId: RecalledQuestionSetId,
  position: Schema.Int,
  text: RecalledQuestionText,
  wordingCertainty: WordingCertainty,
  note: Model.FieldOption(RecalledQuestionNote),
  createdAt: DateTimeUtc,
}) {}

class AppReportRow extends Model.Class<AppReportRow>('backend/database/AppReportRow')({
  id: Model.GeneratedByDb(AppReportId),
  userId: Model.FieldOption(UserId),
  submissionId: Uuid,
  category: AppReportCategory,
  text: AppReportText,
  pageUrl: AppReportPageUrl,
  clientVersion: ClientVersion,
  status: SubmissionStatus,
  editorReply: Model.FieldOption(EditorReply),
  createdAt: DateTimeUtc,
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ExamFeedbackRow extends Model.Class<ExamFeedbackRow>('backend/database/ExamFeedbackRow')({
  id: Model.GeneratedByDb(Uuid),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  examSessionId: ExamSessionId,
  examPart: ExamPart,
  declaredResult: Model.FieldOption(DeclaredExamResult),
  difficulty: Model.FieldOption(ExamDifficulty),
  usefulness: Model.FieldOption(PlatformUsefulness),
  npsScore: Model.FieldOption(NpsScore),
  opinion: Model.FieldOption(ExamFeedbackOpinion),
  opinionQuoteConsent: Schema.Boolean,
  suggestions: Model.FieldOption(ExamFeedbackSuggestions),
  nextStep: ExamFeedbackStep,
  completedAt: Model.FieldOption(DateTimeUtc),
  dismissedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class SubmissionRedactionRow extends Model.Class<SubmissionRedactionRow>(
  'backend/database/SubmissionRedactionRow',
)({
  id: Model.GeneratedByDb(Uuid),
  itemId: WorkItemId,
  type: WorkSource,
  sourceId: Uuid,
  field: RedactionField,
  position: Schema.Int,
  original: Schema.String,
  actorId: Model.FieldOption(UserId),
  expiresAt: DateTimeUtc,
}) {}

export const submissionRedactions = Table.make('submission_redactions', SubmissionRedactionRow)

export const questionReports = Table.make('question_reports', QuestionReportRow)

export const recalledQuestionSets = Table.make('recalled_question_sets', RecalledQuestionSetRow)

export const recalledQuestions = Table.make('recalled_questions', RecalledQuestionRow)

export const appReports = Table.make('app_reports', AppReportRow)

export const examFeedback = Table.make('exam_feedback', ExamFeedbackRow)
