import type {
  ContentUpload,
  UploadedPdf,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { IssuedContentUpload, PdfAsset } from '~backend/runtime/storage/StoredFileModel.js'

export const toResponse = ({
  assetId,
  uploadUrl,
  expiresAt,
}: IssuedContentUpload): ContentUpload => ({
  assetId,
  uploadUrl,
  expiresAt: dateTimeUtcToUtcIsoDateTime(expiresAt),
})

export const toPdfResponse = ({
  id,
  pageCount,
}: typeof PdfAsset.Type): typeof UploadedPdf.Type => ({
  id,
  pageCount,
})
