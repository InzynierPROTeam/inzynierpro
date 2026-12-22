import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ByteSize,
  ContentAssetId,
  type ContentAssetMediaType,
  ImageDimension,
  ImageMediaType,
  pdfMediaType,
  type UploadPurpose,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { type DateTime, type Option, Schema } from 'effect'

export const ImageAsset = Schema.Struct({
  id: ContentAssetId,
  storageKey: Schema.NonEmptyString,
  mediaType: ImageMediaType,
  width: ImageDimension,
  height: ImageDimension,
  size: ByteSize,
})

export const PdfAsset = Schema.Struct({
  id: ContentAssetId,
  storageKey: Schema.NonEmptyString,
  mediaType: Schema.Literal(pdfMediaType),
  size: ByteSize,
  pageCount: DocumentPageCount,
})

export const ContentAsset = Schema.Union([ImageAsset, PdfAsset])

export type ContentAsset = typeof ContentAsset.Type

export const ContentAssetLocation = Schema.Struct({
  id: ContentAssetId,
  storageKey: Schema.NonEmptyString,
})

export type ContentAssetLocation = typeof ContentAssetLocation.Type

export type ImageDetails = Pick<typeof ImageAsset.Type, 'mediaType' | 'width' | 'height'>

export type PendingFile = {
  readonly storageKey: string
  readonly purpose: UploadPurpose
  readonly ownerId: Option.Option<UserId>
  readonly mediaType: ContentAssetMediaType
  readonly createdAt: DateTime.Utc
}

export type IssuedContentUpload = {
  readonly assetId: ContentAssetId
  readonly uploadUrl: string
  readonly expiresAt: DateTime.Utc
}
