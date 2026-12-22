import {
  ExamFeedbackSessionNotCurrent,
  QuestionAlreadyReported,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
  RecalledQuestionSetContextInvalid,
} from '@inzpro/api-contracts/modules/submissions/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failSubmissionsRead = logAndFailInternalServerError('Could not read the submissions.')

export const failSubmissionsWrite = logAndFailInternalServerError('Could not save the submission.')

export const questionReportTargetNotFound = Effect.fail(
  new QuestionReportTargetNotFound({
    type: 'question_report_target_not_found',
    message: 'This question version is not published on the path.',
  }),
)

export const questionReportCommentRequired = Effect.fail(
  new QuestionReportCommentRequired({
    type: 'question_report_comment_required',
    message: 'A report of another problem needs a comment.',
  }),
)

export const questionAlreadyReported = Effect.fail(
  new QuestionAlreadyReported({
    type: 'question_already_reported',
    message: 'You already reported this problem with this question.',
  }),
)

export const recalledQuestionSetContextInvalid = Effect.fail(
  new RecalledQuestionSetContextInvalid({
    type: 'recalled_question_set_context_invalid',
    message: 'The exam session or district chamber does not belong to the path.',
  }),
)

export const examFeedbackSessionNotCurrent = Effect.fail(
  new ExamFeedbackSessionNotCurrent({
    type: 'exam_feedback_session_not_current',
    message: 'Feedback is saved only for the exam session of the current goal.',
  }),
)
