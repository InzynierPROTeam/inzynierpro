import {
  type ContentAssetId,
  type ContentUploadRejection,
} from '@inzpro/domain/modules/learning-content/content-asset'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Data } from 'effect'

export class UnknownContentAsset extends Data.TaggedError('UnknownContentAsset')<{
  readonly assetIds: ReadonlyArray<ContentAssetId>
}> {}

export class UnknownReferenceDocument extends Data.TaggedError('UnknownReferenceDocument') {}

export class ReferenceDocumentPdfUnavailable extends Data.TaggedError(
  'ReferenceDocumentPdfUnavailable',
) {}

export class DocumentDownloadNotAllowed extends Data.TaggedError('DocumentDownloadNotAllowed') {}

export class ReferenceDocumentTextUnavailable extends Data.TaggedError(
  'ReferenceDocumentTextUnavailable',
) {}

export class ContentUploadMissing extends Data.TaggedError('ContentUploadMissing') {}

export class ContentUploadRejected extends Data.TaggedError('ContentUploadRejected')<{
  readonly reason: ContentUploadRejection
}> {}

export class UnavailableQuestionPath extends Data.TaggedError('UnavailableQuestionPath') {}

export class DraftVerificationMismatch extends Data.TaggedError('DraftVerificationMismatch') {}

export class UnlocatedQuestionReference extends Data.TaggedError('UnlocatedQuestionReference') {}

export class UnavailableQuestionReference extends Data.TaggedError(
  'UnavailableQuestionReference',
) {}

export class MismatchedChangeKind extends Data.TaggedError('MismatchedChangeKind') {}

export class UnwithdrawableRevision extends Data.TaggedError('UnwithdrawableRevision') {}

export class SourceConflict extends Data.TaggedError('SourceConflict') {}

export class UnknownEliBuild extends Data.TaggedError('UnknownEliBuild') {}

export class DuplicateEliSection extends Data.TaggedError('DuplicateEliSection')<{
  readonly address: DocumentSectionAddress
}> {}

export class OfficialEliPdfUnavailable extends Data.TaggedError('OfficialEliPdfUnavailable') {}
