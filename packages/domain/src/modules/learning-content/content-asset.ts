import { Schema } from 'effect'
import { bytesPerMebibyte } from '~domain/common/bytes.js'
import { Uuid } from '~domain/common/id.js'

export const ContentAssetId = Uuid.pipe(Schema.brand('ContentAssetId'))

export type ContentAssetId = typeof ContentAssetId.Type

export const pngMediaType = 'image/png'
export const jpegMediaType = 'image/jpeg'
export const webpMediaType = 'image/webp'
export const imageMediaTypes = [pngMediaType, jpegMediaType, webpMediaType] as const
export const pdfMediaType = 'application/pdf'
export const contentAssetMediaTypes = [...imageMediaTypes, pdfMediaType] as const

export const ImageMediaType = Schema.Literals(imageMediaTypes)

export type ImageMediaType = typeof ImageMediaType.Type

export const ContentAssetMediaType = Schema.Literals(contentAssetMediaTypes)

export type ContentAssetMediaType = typeof ContentAssetMediaType.Type

export const ImageDimension = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('ImageDimension'),
)

export type ImageDimension = typeof ImageDimension.Type

export const ByteSize = Schema.Int.check(Schema.isGreaterThan(0)).pipe(Schema.brand('ByteSize'))

export type ByteSize = typeof ByteSize.Type

export const maxPdfUploadSize = ByteSize.make(100 * bytesPerMebibyte)
export const maxImageUploadSize = ByteSize.make(5 * bytesPerMebibyte)

export const missingUploadRejection = 'missing'
export const unsupportedTypeRejection = 'unsupported_type'
export const tooLargeRejection = 'too_large'

export const contentUploadRejections = [
  missingUploadRejection,
  unsupportedTypeRejection,
  tooLargeRejection,
] as const

export const ContentUploadRejection = Schema.Literals(contentUploadRejections)

export type ContentUploadRejection = typeof ContentUploadRejection.Type

export const sourcePdfUpload = 'source_pdf'
export const contentImageUpload = 'content_image'
export const sourceImportUpload = 'source_import'
export const candidateImageUpload = 'candidate_image'

export const uploadPurposes = [
  candidateImageUpload,
  sourcePdfUpload,
  contentImageUpload,
  sourceImportUpload,
] as const

export const UploadPurpose = Schema.Literals(uploadPurposes)

export type UploadPurpose = typeof UploadPurpose.Type
