import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const QuestionReportId = Uuid.pipe(Schema.brand('QuestionReportId'))

export type QuestionReportId = typeof QuestionReportId.Type

export const wrongAnswerReport = 'wrong_answer'
export const unclearContentReport = 'unclear_content'
export const outdatedLegalBasisReport = 'outdated_legal_basis'
export const explanationErrorReport = 'explanation_error'
export const languageErrorReport = 'language_error'
export const otherReport = 'other'

export const questionReportKindValues = [
  wrongAnswerReport,
  unclearContentReport,
  outdatedLegalBasisReport,
  explanationErrorReport,
  languageErrorReport,
  otherReport,
] as const

export const QuestionReportKind = Schema.Literals(questionReportKindValues)

export type QuestionReportKind = typeof QuestionReportKind.Type

export const requiresQuestionReportComment = (kind: QuestionReportKind) => kind === otherReport

export const questionReportCommentMaxLength = 2000

export const QuestionReportComment = Schema.String.check(
  Schema.isMaxLength(questionReportCommentMaxLength),
  Schema.isPattern(/\S/),
).pipe(Schema.brand('QuestionReportComment'))

export type QuestionReportComment = typeof QuestionReportComment.Type

export const writtenSessionLocation = 'written_session'
export const oralSessionLocation = 'oral_session'
export const reviewLocation = 'review'
export const favouritesLocation = 'favourites'
export const mockExamReviewLocation = 'mock_exam_review'
export const readOnlyCardLocation = 'read_only_card'
export const quizLocation = 'quiz'

export const questionReportLocationValues = [
  writtenSessionLocation,
  oralSessionLocation,
  reviewLocation,
  favouritesLocation,
  mockExamReviewLocation,
  readOnlyCardLocation,
  quizLocation,
] as const

export const QuestionReportLocation = Schema.Literals(questionReportLocationValues)

export type QuestionReportLocation = typeof QuestionReportLocation.Type
