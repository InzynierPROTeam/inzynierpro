import { Data } from 'effect'

export class UnknownWrittenQuestion extends Data.TaggedError('UnknownWrittenQuestion') {}

export class UnknownQuestionDocument extends Data.TaggedError('UnknownQuestionDocument') {}

export class StaleWrittenDraft extends Data.TaggedError('StaleWrittenDraft') {}

export class UnverifiedWrittenDraft extends Data.TaggedError('UnverifiedWrittenDraft') {}
