import { Schema } from 'effect'

export class QuestionReportTargetNotFound extends Schema.TaggedError<
  QuestionReportTargetNotFound,
  { readonly brand: unique symbol }
>()('QuestionReportTargetNotFound', {}) {}

export class QuestionReportCommentRequired extends Schema.TaggedError<
  QuestionReportCommentRequired,
  { readonly brand: unique symbol }
>()('QuestionReportCommentRequired', {}) {}

export class QuestionAlreadyReported extends Schema.TaggedError<
  QuestionAlreadyReported,
  { readonly brand: unique symbol }
>()('QuestionAlreadyReported', {}) {}

export class RecalledQuestionSetContextInvalid extends Schema.TaggedError<
  RecalledQuestionSetContextInvalid,
  { readonly brand: unique symbol }
>()('RecalledQuestionSetContextInvalid', {}) {}

export class ExamFeedbackSessionNotCurrent extends Schema.TaggedError<
  ExamFeedbackSessionNotCurrent,
  { readonly brand: unique symbol }
>()('ExamFeedbackSessionNotCurrent', {}) {}

export class SubmissionNotFound extends Schema.TaggedError<
  SubmissionNotFound,
  { readonly brand: unique symbol }
>()('SubmissionNotFound', {}) {}

export class SubmissionIdReused extends Schema.TaggedError<
  SubmissionIdReused,
  { readonly brand: unique symbol }
>()('SubmissionIdReused', {}) {}

export class SubmissionReopenBlocked extends Schema.TaggedError<
  SubmissionReopenBlocked,
  { readonly brand: unique symbol }
>()('SubmissionReopenBlocked', {}) {}
