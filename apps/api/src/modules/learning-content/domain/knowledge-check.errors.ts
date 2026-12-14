import { Data } from 'effect'

export class UnknownKnowledgeCheck extends Data.TaggedError('UnknownKnowledgeCheck') {}

export class StaleKnowledgeCheckDraft extends Data.TaggedError('StaleKnowledgeCheckDraft') {}

export class UnavailableKnowledgeCheckBasis extends Data.TaggedError(
  'UnavailableKnowledgeCheckBasis',
) {}

export class InvalidKnowledgeCheckContent extends Data.TaggedError(
  'InvalidKnowledgeCheckContent',
) {}

export class UnreapprovableKnowledgeCheck extends Data.TaggedError(
  'UnreapprovableKnowledgeCheck',
) {}

export class UnwithdrawableKnowledgeCheckRevision extends Data.TaggedError(
  'UnwithdrawableKnowledgeCheckRevision',
) {}
