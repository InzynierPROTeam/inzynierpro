import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ByteSize,
  ContentAssetId,
  ContentAssetMediaType,
  ImageDimension,
  UploadPurpose,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/runtime/database/Table.js'

class StoredFilesRow extends Model.Class<StoredFilesRow>('backend/database/StoredFilesRow')({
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

class PendingFilesRow extends Model.Class<PendingFilesRow>('backend/database/PendingFilesRow')({
  storageKey: Schema.NonEmptyString,
  purpose: UploadPurpose,
  ownerId: Model.FieldOption(UserId),
  mediaType: ContentAssetMediaType,
  createdAt: DateTimeUtc,
}) {}

export const storedFiles = Table.make('stored_files', StoredFilesRow)

export const pendingFiles = Table.make('pending_files', PendingFilesRow)
