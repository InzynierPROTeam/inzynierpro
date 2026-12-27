import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Schema } from 'effect'

export class GuidelinesVersionUnknown extends Schema.TaggedError<
  GuidelinesVersionUnknown,
  { readonly brand: unique symbol }
>()('GuidelinesVersionUnknown', {}) {}

export class ProposalSourceUnknown extends Schema.TaggedError<
  ProposalSourceUnknown,
  { readonly brand: unique symbol }
>()('ProposalSourceUnknown', {}) {}

export class ProposalSourceMissing extends Schema.TaggedError<
  ProposalSourceMissing,
  { readonly brand: unique symbol }
>()('ProposalSourceMissing', { addresses: Schema.Array(DocumentSectionAddress) }) {}

export class CompatibilityFlagNotFound extends Schema.TaggedError<
  CompatibilityFlagNotFound,
  { readonly brand: unique symbol }
>()('CompatibilityFlagNotFound', {}) {}
