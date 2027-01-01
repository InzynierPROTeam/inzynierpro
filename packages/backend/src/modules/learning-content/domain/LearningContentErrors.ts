import { Schema } from 'effect'

export class CompatibilityCheckPending extends Schema.TaggedError<
  CompatibilityCheckPending,
  { readonly brand: unique symbol }
>()('CompatibilityCheckPending', {}) {}

export class DraftAlreadyOpen extends Schema.TaggedError<
  DraftAlreadyOpen,
  { readonly brand: unique symbol }
>()('DraftAlreadyOpen', {}) {}

export class StaleDraft extends Schema.TaggedError<StaleDraft, { readonly brand: unique symbol }>()(
  'StaleDraft',
  {},
) {}

export class UnverifiedDraft extends Schema.TaggedError<
  UnverifiedDraft,
  { readonly brand: unique symbol }
>()('UnverifiedDraft', {}) {}

export class OutdatedVerification extends Schema.TaggedError<
  OutdatedVerification,
  { readonly brand: unique symbol }
>()('OutdatedVerification', {}) {}

export class MismatchedChangeKind extends Schema.TaggedError<
  MismatchedChangeKind,
  { readonly brand: unique symbol }
>()('MismatchedChangeKind', {}) {}

export class InvalidDraftContent extends Schema.TaggedError<
  InvalidDraftContent,
  { readonly brand: unique symbol }
>()('InvalidDraftContent', {}) {}

export class UnwithdrawableRevision extends Schema.TaggedError<
  UnwithdrawableRevision,
  { readonly brand: unique symbol }
>()('UnwithdrawableRevision', {}) {}

export class DraftVerificationMismatch extends Schema.TaggedError<
  DraftVerificationMismatch,
  { readonly brand: unique symbol }
>()('DraftVerificationMismatch', {}) {}

export class DraftNeedsReview extends Schema.TaggedError<
  DraftNeedsReview,
  { readonly brand: unique symbol }
>()('DraftNeedsReview', {}) {}

export class UnlocatedQuestionReference extends Schema.TaggedError<
  UnlocatedQuestionReference,
  { readonly brand: unique symbol }
>()('UnlocatedQuestionReference', {}) {}

export class UnavailableQuestionReference extends Schema.TaggedError<
  UnavailableQuestionReference,
  { readonly brand: unique symbol }
>()('UnavailableQuestionReference', {}) {}

export class UnavailableQuestionPath extends Schema.TaggedError<
  UnavailableQuestionPath,
  { readonly brand: unique symbol }
>()('UnavailableQuestionPath', {}) {}

export class InvalidOralStructure extends Schema.TaggedError<
  InvalidOralStructure,
  { readonly brand: unique symbol }
>()('InvalidOralStructure', {}) {}

export class UnavailableKnowledgeCheckBasis extends Schema.TaggedError<
  UnavailableKnowledgeCheckBasis,
  { readonly brand: unique symbol }
>()('UnavailableKnowledgeCheckBasis', {}) {}

export class UnreapprovableKnowledgeCheck extends Schema.TaggedError<
  UnreapprovableKnowledgeCheck,
  { readonly brand: unique symbol }
>()('UnreapprovableKnowledgeCheck', {}) {}
