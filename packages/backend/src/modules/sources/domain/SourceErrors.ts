import {
  EditionUse,
  RelocationRefusal,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Schema } from 'effect'

export class SourceConflict extends Schema.TaggedError<
  SourceConflict,
  { readonly brand: unique symbol }
>()('SourceConflict', {}) {}

export class RelocationRefused extends Schema.TaggedError<
  RelocationRefused,
  { readonly brand: unique symbol }
>()('RelocationRefused', { reason: RelocationRefusal }) {}

export class UnitRelocationRecorded extends Schema.TaggedError<
  UnitRelocationRecorded,
  { readonly brand: unique symbol }
>()('UnitRelocationRecorded', {}) {}

export class EditionInUse extends Schema.TaggedError<
  EditionInUse,
  { readonly brand: unique symbol }
>()('EditionInUse', { reason: EditionUse }) {}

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
