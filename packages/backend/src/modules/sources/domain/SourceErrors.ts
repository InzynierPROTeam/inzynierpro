import { Schema } from 'effect'

export class SourceConflict extends Schema.TaggedError<
  SourceConflict,
  { readonly brand: unique symbol }
>()('SourceConflict', {}) {}

export class ReferenceDocumentNotFound extends Schema.TaggedError<
  ReferenceDocumentNotFound,
  { readonly brand: unique symbol }
>()('ReferenceDocumentNotFound', {}) {}

export class ReferenceDocumentTextUnavailable extends Schema.TaggedError<
  ReferenceDocumentTextUnavailable,
  { readonly brand: unique symbol }
>()('ReferenceDocumentTextUnavailable', {}) {}

export class ReferenceDocumentPdfUnavailable extends Schema.TaggedError<
  ReferenceDocumentPdfUnavailable,
  { readonly brand: unique symbol }
>()('ReferenceDocumentPdfUnavailable', {}) {}

export class DocumentDownloadNotAllowed extends Schema.TaggedError<
  DocumentDownloadNotAllowed,
  { readonly brand: unique symbol }
>()('DocumentDownloadNotAllowed', {}) {}
