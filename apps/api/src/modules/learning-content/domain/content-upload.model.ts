import type {
  ContentAssetMediaType,
  ByteSize,
  ContentAssetId,
  ImageDimension,
  ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import type { DateTime } from 'effect'

export type ContentUpload = {
  readonly mediaType: ContentAssetMediaType
  readonly id: ContentAssetId
  readonly createdAt: DateTime.Utc
}

export type IssuedContentUpload = {
  readonly assetId: ContentAssetId
  readonly uploadUrl: string
  readonly expiresAt: DateTime.Utc
}

export type StaleContentUpload = {
  readonly id: ContentAssetId
  readonly isRecorded: boolean
}

export type ImageDetails = {
  readonly mediaType: ImageMediaType
  readonly width: ImageDimension
  readonly height: ImageDimension
}

export type ImageAsset = ImageDetails & {
  readonly id: ContentAssetId
  readonly size: ByteSize
}
