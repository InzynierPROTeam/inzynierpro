import { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'
import {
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
