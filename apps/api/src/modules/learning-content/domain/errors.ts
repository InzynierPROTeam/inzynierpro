import type {
  ContentAssetId,
  ContentUploadRejection,
} from '@inzpro/domain/modules/learning-content/content-asset'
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

export class UnknownWrittenQuestion extends Data.TaggedError('UnknownWrittenQuestion') {}

export class UnknownQuestionDocument extends Data.TaggedError('UnknownQuestionDocument') {}

export class UnavailableQuestionPath extends Data.TaggedError('UnavailableQuestionPath') {}

export class StaleWrittenDraft extends Data.TaggedError('StaleWrittenDraft') {}
