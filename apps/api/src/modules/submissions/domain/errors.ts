import { Data } from 'effect'

export class QuestionReportTargetNotFound extends Data.TaggedError(
  'QuestionReportTargetNotFound',
) {}

export class QuestionReportCommentRequired extends Data.TaggedError(
  'QuestionReportCommentRequired',
) {}

export class QuestionAlreadyReported extends Data.TaggedError('QuestionAlreadyReported') {}

export class RecalledQuestionSetContextInvalid extends Data.TaggedError(
  'RecalledQuestionSetContextInvalid',
) {}

export class RecalledQuestionSetSessionMissing extends Data.TaggedError(
  'RecalledQuestionSetSessionMissing',
) {}
