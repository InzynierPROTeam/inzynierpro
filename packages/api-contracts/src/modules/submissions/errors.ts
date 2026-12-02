import { Schema } from 'effect'
import {
  ConflictAnnotations,
  errorFields,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
} from '~api-contracts/utils/api-error.js'

export class QuestionReportTargetNotFound extends Schema.TaggedError<
  QuestionReportTargetNotFound,
  { readonly brand: unique symbol }
>()(
  'QuestionReportTargetNotFound',
  errorFields('question_report_target_not_found'),
  NotFoundAnnotations(),
) {}

export class QuestionReportCommentRequired extends Schema.TaggedError<
  QuestionReportCommentRequired,
  { readonly brand: unique symbol }
>()(
  'QuestionReportCommentRequired',
  errorFields('question_report_comment_required'),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionAlreadyReported extends Schema.TaggedError<
  QuestionAlreadyReported,
  { readonly brand: unique symbol }
>()('QuestionAlreadyReported', errorFields('question_already_reported'), ConflictAnnotations()) {}

export class RecalledQuestionSetContextInvalid extends Schema.TaggedError<
  RecalledQuestionSetContextInvalid,
  { readonly brand: unique symbol }
>()(
  'RecalledQuestionSetContextInvalid',
  errorFields('recalled_question_set_context_invalid'),
  UnprocessableEntityAnnotations(),
) {}

export class ExamFeedbackSessionNotCurrent extends Schema.TaggedError<
  ExamFeedbackSessionNotCurrent,
  { readonly brand: unique symbol }
>()(
  'ExamFeedbackSessionNotCurrent',
  errorFields('exam_feedback_session_not_current'),
  ConflictAnnotations(),
) {}
