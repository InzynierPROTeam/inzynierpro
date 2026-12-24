import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Schema } from 'effect'

export class EliUnavailable extends Schema.TaggedError<
  EliUnavailable,
  { readonly brand: unique symbol }
>()('EliUnavailable', { identifier: EliIdentifier, cause: Schema.Defect() }) {}

export class OfficialEliPdfUnavailable extends Schema.TaggedError<
  OfficialEliPdfUnavailable,
  { readonly brand: unique symbol }
>()('OfficialEliPdfUnavailable', {}) {}

export class DuplicateEliSection extends Schema.TaggedError<
  DuplicateEliSection,
  { readonly brand: unique symbol }
>()('DuplicateEliSection', { address: DocumentSectionAddress }) {}

export class EliBuildNotFound extends Schema.TaggedError<
  EliBuildNotFound,
  { readonly brand: unique symbol }
>()('EliBuildNotFound', {}) {}

export class UnreadableEliDocument extends Schema.TaggedError<
  UnreadableEliDocument,
  { readonly brand: unique symbol }
>()('UnreadableEliDocument', { reason: Schema.String }) {}
