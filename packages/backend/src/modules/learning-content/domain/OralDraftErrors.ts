import { Data } from 'effect'

export class UnknownOralQuestion extends Data.TaggedError('UnknownOralQuestion') {}

export class UnknownOralCategory extends Data.TaggedError('UnknownOralCategory') {}

export class StaleOralDraft extends Data.TaggedError('StaleOralDraft') {}

export class UnverifiedOralDraft extends Data.TaggedError('UnverifiedOralDraft') {}

export class InvalidOralStructure extends Data.TaggedError('InvalidOralStructure') {}

export class InvalidOralDraftContent extends Data.TaggedError('InvalidOralDraftContent') {}
