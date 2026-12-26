import { Schema } from 'effect'
import {
  ConflictAnnotations,
  contractError,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
} from '~api-contracts/utils/api-error.js'

export class QuestionReportTargetNotFound extends Schema.TaggedError<
  QuestionReportTargetNotFound,
  { readonly brand: unique symbol }
>()(
  'QuestionReportTargetNotFound',
  contractError(
    'question_report_target_not_found',
    'This question version is not published on the path.',
  ),
  NotFoundAnnotations(),
) {}

export class QuestionReportCommentRequired extends Schema.TaggedError<
  QuestionReportCommentRequired,
  { readonly brand: unique symbol }
>()(
  'QuestionReportCommentRequired',
  contractError('question_report_comment_required', 'A report of another problem needs a comment.'),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionAlreadyReported extends Schema.TaggedError<
  QuestionAlreadyReported,
  { readonly brand: unique symbol }
>()(
  'QuestionAlreadyReported',
  contractError(
    'question_already_reported',
    'You already reported this problem with this question.',
  ),
  ConflictAnnotations(),
) {}

export class RecalledQuestionSetContextInvalid extends Schema.TaggedError<
  RecalledQuestionSetContextInvalid,
  { readonly brand: unique symbol }
>()(
  'RecalledQuestionSetContextInvalid',
  contractError(
    'recalled_question_set_context_invalid',
    'The exam session or district chamber does not belong to the path.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class ExamFeedbackSessionNotCurrent extends Schema.TaggedError<
  ExamFeedbackSessionNotCurrent,
  { readonly brand: unique symbol }
>()(
  'ExamFeedbackSessionNotCurrent',
  contractError(
    'exam_feedback_session_not_current',
    'Feedback is saved only for the exam session of the current goal.',
  ),
  ConflictAnnotations(),
) {}

export class SubmissionIdReused extends Schema.TaggedError<
  SubmissionIdReused,
  { readonly brand: unique symbol }
>()(
  'SubmissionIdReused',
  contractError('submission_id_reused', 'Another submission already used this identifier.'),
  ConflictAnnotations(),
) {}
