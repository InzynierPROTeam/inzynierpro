import { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { RelocationRefusal } from '@inzpro/domain/modules/learning-content/document-edition'
import { Schema } from 'effect'
import {
  ConflictAnnotations,
  ForbiddenAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class EliBuildNotFound extends Schema.TaggedError<
  EliBuildNotFound,
  { readonly brand: unique symbol }
>()(
  'EliBuildNotFound',
  contractError('eli_build_not_found', 'The requested ELI build was not found.'),
  NotFoundAnnotations(),
) {}

export class ReferenceDocumentNotFound extends Schema.TaggedError<
  ReferenceDocumentNotFound,
  { readonly brand: unique symbol }
>()(
  'ReferenceDocumentNotFound',
  contractError('reference_document_not_found', 'The selected reference document was not found.'),
  NotFoundAnnotations(),
) {}

export class DocumentDownloadNotAllowed extends Schema.TaggedError<
  DocumentDownloadNotAllowed,
  { readonly brand: unique symbol }
>()(
  'DocumentDownloadNotAllowed',
  contractError('document_download_not_allowed', 'Downloading this document is not allowed.'),
  ForbiddenAnnotations(),
) {}

export class ContentUploadNotFound extends Schema.TaggedError<
  ContentUploadNotFound,
  { readonly brand: unique symbol }
>()(
  'ContentUploadNotFound',
  contractError(
    'content_upload_not_found',
    'This upload does not exist or can no longer be confirmed.',
  ),
  NotFoundAnnotations(),
) {}

export class ContentUploadRejected extends Schema.TaggedError<
  ContentUploadRejected,
  { readonly brand: unique symbol }
>()(
  'ContentUploadRejected',
  {
    ...contractError('content_upload_rejected', 'The uploaded file is not an accepted file.'),
    reason: ContentUploadRejection,
  },
  UnprocessableEntityAnnotations(),
) {}

export class QuestionPathUnavailable extends Schema.TaggedError<
  QuestionPathUnavailable,
  { readonly brand: unique symbol }
>()(
  'QuestionPathUnavailable',
  contractError(
    'question_path_unavailable',
    'A selected path does not include the document of this question.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionImageUnknown extends Schema.TaggedError<
  QuestionImageUnknown,
  { readonly brand: unique symbol }
>()(
  'QuestionImageUnknown',
  contractError('question_image_unknown', 'The draft uses an image that was not uploaded.'),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionReferenceDocumentUnknown extends Schema.TaggedError<
  QuestionReferenceDocumentUnknown,
  { readonly brand: unique symbol }
>()(
  'QuestionReferenceDocumentUnknown',
  contractError(
    'question_reference_document_unknown',
    'A reference cites a document that does not exist.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionReferenceUnavailable extends Schema.TaggedError<
  QuestionReferenceUnavailable,
  { readonly brand: unique symbol }
>()(
  'QuestionReferenceUnavailable',
  contractError(
    'question_reference_unavailable',
    'The checked edition does not contain the cited unit or page.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class QuestionReferenceUnlocated extends Schema.TaggedError<
  QuestionReferenceUnlocated,
  { readonly brand: unique symbol }
>()(
  'QuestionReferenceUnlocated',
  contractError(
    'question_reference_unlocated',
    'An essential reference must name a unit or page of this edition.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class DraftVerificationOutdated extends Schema.TaggedError<
  DraftVerificationOutdated,
  { readonly brand: unique symbol }
>()(
  'DraftVerificationOutdated',
  contractError(
    'draft_verification_outdated',
    'A referenced edition was replaced. Verify this draft again.',
  ),
  ConflictAnnotations(),
) {}

export class ChangeKindMismatch extends Schema.TaggedError<
  ChangeKindMismatch,
  { readonly brand: unique symbol }
>()(
  'ChangeKindMismatch',
  contractError(
    'change_kind_mismatch',
    'Choose a change kind for a published question and none for its first publication. After a withdrawal the change must be substantive.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class SourceConflict extends Schema.TaggedError<
  SourceConflict,
  { readonly brand: unique symbol }
>()(
  'SourceConflict',
  contractError('source_conflict', 'The source conflicts with the current catalogue.'),
  ConflictAnnotations(),
) {}

export class RelocationRefused extends Schema.TaggedError<
  RelocationRefused,
  { readonly brand: unique symbol }
>()(
  'RelocationRefused',
  {
    ...contractError(
      'relocation_refused',
      'The relocation does not match the units of the two editions.',
    ),
    reason: RelocationRefusal,
  },
  UnprocessableEntityAnnotations(),
) {}

export class UnitRelocationRecorded extends Schema.TaggedError<
  UnitRelocationRecorded,
  { readonly brand: unique symbol }
>()(
  'UnitRelocationRecorded',
  contractError(
    'unit_relocation_recorded',
    'A later edition records a relocation from a unit of this edition.',
  ),
  ConflictAnnotations(),
) {}

export class EditionInUse extends Schema.TaggedError<
  EditionInUse,
  { readonly brand: unique symbol }
>()(
  'EditionInUse',
  contractError('edition_in_use', 'Other records depend on this edition.'),
  ConflictAnnotations(),
) {}
