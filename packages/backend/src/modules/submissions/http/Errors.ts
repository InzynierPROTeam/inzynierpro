import {
  ExamFeedbackSessionNotCurrent,
  QuestionAlreadyReported,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
  RecalledQuestionSetContextInvalid,
} from '@inzpro/api-contracts/modules/submissions/errors'
import { Effect } from 'effect'

export const questionReportTargetNotFound = Effect.fail(new QuestionReportTargetNotFound())

export const questionReportCommentRequired = Effect.fail(new QuestionReportCommentRequired())

export const questionAlreadyReported = Effect.fail(new QuestionAlreadyReported())

export const recalledQuestionSetContextInvalid = Effect.fail(
  new RecalledQuestionSetContextInvalid(),
)

export const examFeedbackSessionNotCurrent = Effect.fail(new ExamFeedbackSessionNotCurrent())
