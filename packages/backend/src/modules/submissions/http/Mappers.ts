import type {
  ExamFeedbackAnswers as ExamFeedbackAnswersDto,
  ReportQuestionPayload,
  SubmitRecalledQuestionSetPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import type {
  AppReportSubmission,
  ExamFeedback as ExamFeedbackDto,
  MySubmission,
  QuestionReportSubmission,
  RecalledQuestionSetSubmission,
} from '@inzpro/api-contracts/modules/submissions/responses'
import {
  dateTimeUtcToUtcIsoDateTime,
  utcIsoDateTimeToDateTimeUtc,
} from '@inzpro/domain/common/date-time'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Match, Option } from 'effect'
import type { AppReport } from '~backend/modules/submissions/domain/AppReportModel.js'
import type {
  ExamFeedback,
  ExamFeedbackAnswers,
} from '~backend/modules/submissions/domain/ExamFeedbackModel.js'
import type {
  NewQuestionReport,
  ReportedQuestionReport,
} from '~backend/modules/submissions/domain/QuestionReportModel.js'
import type {
  NewRecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from '~backend/modules/submissions/domain/RecalledQuestionSetModel.js'
import type { ReportedSubmission } from '~backend/modules/submissions/domain/SubmissionModel.js'

export const fromReportQuestionPayload = (payload: ReportQuestionPayload): NewQuestionReport => ({
  target: payload.target,
  kind: payload.kind,
  comment: Option.fromNullOr(payload.comment),
  location: payload.location,
  locationId: Option.fromNullOr(payload.locationId),
  clientVersion: payload.clientVersion,
})

export const toQuestionReportSubmissionDto = ({
  report,
  questionText,
}: ReportedQuestionReport): QuestionReportSubmission => ({
  type: questionReportSubmission,
  id: report.id,
  qualificationPathId: report.qualificationPathId,
  kind: report.kind,
  question: { ...report.target, text: Option.getOrNull(questionText) },
  comment: Option.getOrNull(report.comment),
  location: report.location,
  status: report.status,
  editorReply: Option.getOrNull(report.editorReply),
  createdAt: dateTimeUtcToUtcIsoDateTime(report.createdAt),
})

export const fromSubmitRecalledQuestionSetPayload = (
  payload: SubmitRecalledQuestionSetPayload,
): NewRecalledQuestionSet => ({
  context: {
    examSessionId: payload.examSessionId,
    districtChamberId: Option.fromNullOr(payload.districtChamberId),
    examPart: payload.examPart,
    examDate: Option.map(Option.fromNullOr(payload.examDate), utcIsoDateTimeToDateTimeUtc),
  },
  items: payload.items.map(item => ({
    text: item.text,
    wordingCertainty: item.wordingCertainty,
    note: Option.fromNullOr(item.note),
  })),
})

export const toRecalledQuestionSetSubmissionDto = ({
  set,
  examSession,
  districtChamber,
}: ReportedRecalledQuestionSet): RecalledQuestionSetSubmission => ({
  type: recalledQuestionSetSubmission,
  id: set.id,
  qualificationPathId: set.qualificationPathId,
  examSession: { id: examSession.id, name: examSession.name },
  districtChamber: Option.getOrNull(
    Option.map(districtChamber, chamber => ({ id: chamber.id, name: chamber.name })),
  ),
  examPart: set.context.examPart,
  examDate: Option.getOrNull(Option.map(set.context.examDate, dateTimeUtcToUtcIsoDateTime)),
  items: set.items.map(item => ({
    text: item.text,
    wordingCertainty: item.wordingCertainty,
    note: Option.getOrNull(item.note),
  })),
  status: set.status,
  editorReply: Option.getOrNull(set.editorReply),
  createdAt: dateTimeUtcToUtcIsoDateTime(set.createdAt),
})

export const toAppReportSubmissionDto = (report: AppReport): AppReportSubmission => ({
  type: appReportSubmission,
  id: report.id,
  category: report.category,
  text: report.text,
  pageUrl: report.pageUrl,
  status: report.status,
  editorReply: Option.getOrNull(report.editorReply),
  createdAt: dateTimeUtcToUtcIsoDateTime(report.createdAt),
})

export const toMySubmissionDto = Match.type<ReportedSubmission>().pipe(
  Match.withReturnType<MySubmission>(),
  Match.discriminators('type')({
    [questionReportSubmission]: submission => toQuestionReportSubmissionDto(submission.reported),
    [recalledQuestionSetSubmission]: submission =>
      toRecalledQuestionSetSubmissionDto(submission.reported),
    [appReportSubmission]: submission => toAppReportSubmissionDto(submission.reported),
  }),
  Match.exhaustive,
)

export const fromExamFeedbackAnswersDto = (
  answers: ExamFeedbackAnswersDto,
): ExamFeedbackAnswers => ({
  declaredResult: Option.fromNullOr(answers.declaredResult),
  difficulty: Option.fromNullOr(answers.difficulty),
  usefulness: Option.fromNullOr(answers.usefulness),
  npsScore: Option.fromNullOr(answers.npsScore),
  opinion: Option.fromNullOr(answers.opinion),
  opinionQuoteConsent: answers.opinionQuoteConsent,
  suggestions: Option.fromNullOr(answers.suggestions),
})

export const toExamFeedbackDto = ({
  examPart,
  examSession,
  isAfterExam,
  isDismissed,
  isCompleted,
  nextStep,
  answers,
}: ExamFeedback): ExamFeedbackDto => ({
  examPart,
  examSession,
  isAfterExam,
  isDismissed,
  isCompleted,
  nextStep,
  answers: {
    declaredResult: Option.getOrNull(answers.declaredResult),
    difficulty: Option.getOrNull(answers.difficulty),
    usefulness: Option.getOrNull(answers.usefulness),
    npsScore: Option.getOrNull(answers.npsScore),
    opinion: Option.getOrNull(answers.opinion),
    opinionQuoteConsent: answers.opinionQuoteConsent,
    suggestions: Option.getOrNull(answers.suggestions),
  },
})
