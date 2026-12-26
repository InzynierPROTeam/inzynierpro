import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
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
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  maxRecalledQuestionsPerSet,
  minRecalledQuestionsPerSet,
  RecalledQuestionNote,
  RecalledQuestionText,
  WordingCertainty,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'

export const QuestionReportTarget = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(writtenQuestionRevision), revisionId: QuestionRevisionId }),
  Schema.Struct({ kind: Schema.Literal(oralQuestionRevision), revisionId: OralRevisionId }),
  Schema.Struct({
    kind: Schema.Literal(knowledgeCheckRevision),
    revisionId: OralKnowledgeCheckRevisionId,
  }),
])

export type QuestionReportTarget = typeof QuestionReportTarget.Type

export const ReportQuestionPayload = Schema.Struct({
  target: QuestionReportTarget,
  kind: QuestionReportKind,
  comment: Schema.NullOr(QuestionReportComment),
  location: QuestionReportLocation,
  // CONTRACT: Identifies the study session (including reviews and favourites), attempt, quiz or read-only card's question. Null leaves that record unspecified.
  locationId: Schema.NullOr(Uuid),
  clientVersion: ClientVersion,
})

export type ReportQuestionPayload = typeof ReportQuestionPayload.Type

export const RecalledQuestion = Schema.Struct({
  text: RecalledQuestionText,
  wordingCertainty: WordingCertainty,
  note: Schema.NullOr(RecalledQuestionNote),
})

export type RecalledQuestion = typeof RecalledQuestion.Type

export const SubmitRecalledQuestionSetPayload = Schema.Struct({
  // CONTRACT: Chosen by the client for one submission and repeated when it is sent again.
  submissionId: Uuid,
  examSessionId: ExamSessionId,
  districtChamberId: Schema.NullOr(DistrictChamberId),
  examPart: ExamPart,
  // CONTRACT: Null when the learner does not know the date of this exam part.
  examDate: Schema.NullOr(UtcIsoDateTime),
  items: Schema.Array(RecalledQuestion).check(
    Schema.isMinLength(minRecalledQuestionsPerSet),
    Schema.isMaxLength(maxRecalledQuestionsPerSet),
  ),
})

export type SubmitRecalledQuestionSetPayload = typeof SubmitRecalledQuestionSetPayload.Type

export const SubmitAppReportPayload = Schema.Struct({
  // CONTRACT: Chosen by the client for one submission and repeated when it is sent again.
  submissionId: Uuid,
  category: AppReportCategory,
  text: AppReportText,
  pageUrl: AppReportPageUrl,
  clientVersion: ClientVersion,
})

export type SubmitAppReportPayload = typeof SubmitAppReportPayload.Type

export const ExamFeedbackParams = Schema.Struct({
  qualificationPathId: QualificationPathId,
  examPart: ExamPart,
})

export const ExamFeedbackAnswers = Schema.Struct({
  declaredResult: Schema.NullOr(DeclaredExamResult),
  difficulty: Schema.NullOr(ExamDifficulty),
  usefulness: Schema.NullOr(PlatformUsefulness),
  npsScore: Schema.NullOr(NpsScore),
  opinion: Schema.NullOr(ExamFeedbackOpinion),
  opinionQuoteConsent: Schema.Boolean,
  suggestions: Schema.NullOr(ExamFeedbackSuggestions),
})

export type ExamFeedbackAnswers = typeof ExamFeedbackAnswers.Type

export const SaveExamFeedbackPayload = Schema.Struct({
  examSessionId: ExamSessionId,
  step: ExamFeedbackStep,
  answers: ExamFeedbackAnswers,
})

export type SaveExamFeedbackPayload = typeof SaveExamFeedbackPayload.Type

export const DismissExamFeedbackPayload = Schema.Struct({ examSessionId: ExamSessionId })

export type DismissExamFeedbackPayload = typeof DismissExamFeedbackPayload.Type
