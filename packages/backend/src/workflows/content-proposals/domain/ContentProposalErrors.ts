import { Schema } from 'effect'

export class GuidelinesVersionUnknown extends Schema.TaggedError<
  GuidelinesVersionUnknown,
  { readonly brand: unique symbol }
>()('GuidelinesVersionUnknown', {}) {}

export class ProposalSourceUnknown extends Schema.TaggedError<
  ProposalSourceUnknown,
  { readonly brand: unique symbol }
>()('ProposalSourceUnknown', {}) {}

export class CompatibilityFlagNotFound extends Schema.TaggedError<
  CompatibilityFlagNotFound,
  { readonly brand: unique symbol }
>()('CompatibilityFlagNotFound', {}) {}
