import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ByteSize,
  type ContentAssetId,
  pdfMediaType,
  maxPdfUploadSize,
  maxImageUploadSize,
  missingUploadRejection,
  tooLargeRejection,
  unsupportedTypeRejection,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { DateTime, Effect, Option, Schema } from 'effect'
import { PDFDocument } from 'pdf-lib'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'

import type { ImageAsset } from '../domain/content-upload.model.js'
import {
  uploadPolicy,
  pdfUploadPolicy,
  imageUploadPolicy,
  contentAssetKey,
  isConfirmable,
  readImageDetails,
  stagedUploadKey,
} from '../domain/content-upload.rules.js'
import { ContentUploadMissing, ContentUploadRejected } from '../domain/errors.js'
import type { PdfAsset } from '../domain/learning-content.model.js'
import { ContentAssetReader } from './content-asset.reader.js'
import { ContentUploadReader } from './content-upload.reader.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import type { FileStorageError, LearningContentReadError } from './errors.js'
import { FileStorage, signedReadLifetime } from './file-storage.service.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { SourceReader } from './source.reader.js'

const readStagedFile = Effect.fn('LearningContent.readStagedFile')(function* (
  assetId: ContentAssetId,
  limit: ByteSize,
) {
  const fileStorage = yield* FileStorage
  const key = stagedUploadKey(assetId)
  const storedSize = yield* fileStorage.storedSize(key)

  if (Option.isNone(storedSize)) {
    return yield* new ContentUploadRejected({ reason: missingUploadRejection })
  }

  if (storedSize.value > limit) {
    return yield* new ContentUploadRejected({ reason: tooLargeRejection })
  }

  const body = yield* fileStorage.read(key)

  if (body.byteLength > limit) {
    return yield* new ContentUploadRejected({ reason: tooLargeRejection })
  }

  return body
})

const readStagedImage = Effect.fn('LearningContent.readStagedImage')(function* (
  assetId: ContentAssetId,
) {
  const body = yield* readStagedFile(assetId, maxImageUploadSize)
  const details = readImageDetails(body)

  if (Option.isNone(details)) {
    return yield* new ContentUploadRejected({ reason: unsupportedTypeRejection })
  }

  return { body, asset: { id: assetId, size: ByteSize.make(body.byteLength), ...details.value } }
})

const readStagedPdf = Effect.fn('LearningContent.readStagedPdf')(function* (
  assetId: ContentAssetId,
) {
  const body = yield* readStagedFile(assetId, maxPdfUploadSize)

  const count = yield* Effect.tryPromise({
    try: async () => (await PDFDocument.load(body, { updateMetadata: false })).getPageCount(),
    catch: () => new ContentUploadRejected({ reason: unsupportedTypeRejection }),
  })

  if (!Schema.is(DocumentPageCount)(count)) {
    return yield* new ContentUploadRejected({ reason: unsupportedTypeRejection })
  }

  return {
    body,
    asset: {
      id: assetId,
      mediaType: pdfMediaType,
      size: ByteSize.make(body.byteLength),
      pageCount: count,
    } as const,
  }
})

type UploadedAsset = ImageAsset | Omit<typeof PdfAsset.Type, 'storageKey'>

const confirmAsset = Effect.fn('LearningContent.confirmAsset')(function* <A extends UploadedAsset>(
  userId: UserId,
  assetId: ContentAssetId,
  policy: ReturnType<typeof uploadPolicy>,
  existingAsset: Effect.Effect<Option.Option<A>, LearningContentReadError>,
  read: Effect.Effect<
    { body: Uint8Array; asset: A },
    ContentUploadRejected | FileStorageError,
    FileStorage
  >,
) {
  const contentUploadReader = yield* ContentUploadReader
  const contentUploadRepository = yield* ContentUploadRepository
  const learningContentRepository = yield* LearningContentRepository
  const fileStorage = yield* FileStorage
  const transaction = yield* Transaction
  const staffAccountService = yield* StaffAccountService
  const staffActivityService = yield* StaffActivityService

  const recordConfirmation = Effect.gen(function* () {
    yield* staffAccountService.lockManagement
    yield* requirePermission(userId, policy.permission)
    yield* staffActivityService.record({
      actorId: userId,
      operation: policy.confirm,
      resourceId: assetId,
    })
  })

  const existing = yield* existingAsset

  if (Option.isSome(existing)) {
    yield* transaction.run(recordConfirmation)

    return existing.value
  }

  const upload = yield* contentUploadReader.find(assetId)

  if (
    Option.isNone(upload) ||
    uploadPolicy(upload.value.mediaType).permission !== policy.permission ||
    !isConfirmable(upload.value, yield* DateTime.now)
  ) {
    return yield* new ContentUploadMissing()
  }

  const { body, asset } = yield* read
  const storageKey = contentAssetKey(assetId)

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* recordConfirmation
      yield* contentUploadRepository.lock(assetId)

      const recorded = yield* existingAsset

      if (Option.isSome(recorded)) {
        return recorded.value
      }

      yield* fileStorage.put({ key: storageKey, mediaType: asset.mediaType, body })
      yield* learningContentRepository.createAsset({ ...asset, storageKey })

      return asset
    }),
  )
})

export const confirmContentUpload = Effect.fn('LearningContent.confirmContentUpload')(function* (
  userId: UserId,
  assetId: ContentAssetId,
) {
  yield* requirePermission(userId, imageUploadPolicy.permission)

  const fileStorage = yield* FileStorage

  const url = yield* fileStorage.signedGetUrl(contentAssetKey(assetId), signedReadLifetime)

  const asset = yield* confirmAsset(
    userId,
    assetId,
    imageUploadPolicy,
    (yield* ContentAssetReader).image(assetId),
    readStagedImage(assetId),
  )

  return { ...asset, url }
})

export const confirmSourcePdf = Effect.fn('LearningContent.confirmSourcePdf')(function* (
  userId: UserId,
  assetId: ContentAssetId,
) {
  yield* requirePermission(userId, pdfUploadPolicy.permission)

  const asset = yield* confirmAsset<Omit<typeof PdfAsset.Type, 'storageKey'>>(
    userId,
    assetId,
    pdfUploadPolicy,
    (yield* SourceReader).pdf(assetId),
    readStagedPdf(assetId),
  )

  return { id: asset.id, pageCount: asset.pageCount }
})
