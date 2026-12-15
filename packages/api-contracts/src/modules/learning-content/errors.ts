import { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'
import {
  ConflictAnnotations,
  ForbiddenAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  errorFields,
} from '~api-contracts/utils/api-error.js'

export class EliBuildNotFound extends Schema.TaggedError<
  EliBuildNotFound,
  { readonly brand: unique symbol }
>()('EliBuildNotFound', errorFields('eli_build_not_found'), NotFoundAnnotations()) {}

export class ReferenceDocumentNotFound extends Schema.TaggedError<
  ReferenceDocumentNotFound,
  { readonly brand: unique symbol }
>()(
  'ReferenceDocumentNotFound',
  errorFields('reference_document_not_found'),
  NotFoundAnnotations(),
) {}

export class DocumentDownloadNotAllowed extends Schema.TaggedError<
  DocumentDownloadNotAllowed,
  { readonly brand: unique symbol }
>()(
  'DocumentDownloadNotAllowed',
  errorFields('document_download_not_allowed'),
  ForbiddenAnnotations(),
) {}

export class ContentUploadNotFound extends Schema.TaggedError<
  ContentUploadNotFound,
  { readonly brand: unique symbol }
>()('ContentUploadNotFound', errorFields('content_upload_not_found'), NotFoundAnnotations()) {}

export class ContentUploadRejected extends Schema.TaggedError<
  ContentUploadRejected,
  { readonly brand: unique symbol }
>()(
  'ContentUploadRejected',
  { ...errorFields('content_upload_rejected'), reason: ContentUploadRejection },
  UnprocessableEntityAnnotations(),
) {}

export class QuestionPathUnavailable extends Schema.TaggedError<
  QuestionPathUnavailable,
  { readonly brand: unique symbol }
>()(
  'QuestionPathUnavailable',
  errorFields('question_path_unavailable'),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionImageUnknown extends Schema.TaggedError<
  QuestionImageUnknown,
  { readonly brand: unique symbol }
>()(
  'QuestionImageUnknown',
  errorFields('question_image_unknown'),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionReferenceDocumentUnknown extends Schema.TaggedError<
  QuestionReferenceDocumentUnknown,
  { readonly brand: unique symbol }
>()(
  'QuestionReferenceDocumentUnknown',
  errorFields('question_reference_document_unknown'),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionReferenceUnavailable extends Schema.TaggedError<
  QuestionReferenceUnavailable,
  { readonly brand: unique symbol }
>()(
  'QuestionReferenceUnavailable',
  errorFields('question_reference_unavailable'),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionReferenceUnlocated extends Schema.TaggedError<
  QuestionReferenceUnlocated,
  { readonly brand: unique symbol }
>()(
  'QuestionReferenceUnlocated',
  errorFields('question_reference_unlocated'),
  UnprocessableEntityAnnotations(),
) {}

export class ChangeKindMismatch extends Schema.TaggedError<
  ChangeKindMismatch,
  { readonly brand: unique symbol }
>()('ChangeKindMismatch', errorFields('change_kind_mismatch'), UnprocessableEntityAnnotations()) {}

export class SourceConflict extends Schema.TaggedError<
  SourceConflict,
  { readonly brand: unique symbol }
>()('SourceConflict', errorFields('source_conflict'), ConflictAnnotations()) {}
