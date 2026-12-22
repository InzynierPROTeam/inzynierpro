import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  ByteSize,
  ContentAssetId,
  ContentAssetMediaType,
  ImageDimension,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'

class ContentAssetsRow extends Model.Class<ContentAssetsRow>('api/database/ContentAssetsRow')({
  id: ContentAssetId,
  storageKey: Schema.NonEmptyString,
  mediaType: ContentAssetMediaType,
  width: Model.FieldOption(ImageDimension),
  height: Model.FieldOption(ImageDimension),
  sizeBytes: ByteSize,
  pageCount: Model.FieldOption(DocumentPageCount),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ContentUploadsRow extends Model.Class<ContentUploadsRow>('api/database/ContentUploadsRow')({
  mediaType: ContentAssetMediaType,
  id: ContentAssetId,
  createdAt: DateTimeUtc,
}) {}

export const contentAssets = Table.make('content_assets', ContentAssetsRow)

export const contentUploads = Table.make('content_uploads', ContentUploadsRow)
