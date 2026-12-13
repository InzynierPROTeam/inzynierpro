import { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'
import {
  ConflictAnnotations,
  errorFields,
  ForbiddenAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
} from '~api-contracts/utils/api-error.js'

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

export class WrittenQuestionNotFound extends Schema.TaggedError<
  WrittenQuestionNotFound,
  { readonly brand: unique symbol }
>()('WrittenQuestionNotFound', errorFields('written_question_not_found'), NotFoundAnnotations()) {}

export class QuestionDocumentNotFound extends Schema.TaggedError<
  QuestionDocumentNotFound,
  { readonly brand: unique symbol }
>()(
  'QuestionDocumentNotFound',
  errorFields('question_document_not_found'),
  NotFoundAnnotations(),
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

export class WrittenDraftConflict extends Schema.TaggedError<
  WrittenDraftConflict,
  { readonly brand: unique symbol }
>()('WrittenDraftConflict', errorFields('written_draft_conflict'), ConflictAnnotations()) {}
