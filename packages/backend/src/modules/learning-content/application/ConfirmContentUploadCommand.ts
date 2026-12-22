import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { requirePermission } from '~backend/modules/staff/application/StaffAccessPolicy.js'
import { StaffAccountService } from '~backend/modules/staff/application/StaffAccountService.js'
import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import type { ContentAsset } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { ContentUploadMissing } from '~backend/runtime/storage/UploadErrors.js'
import { isConfirmable } from '~backend/runtime/storage/UploadRules.js'

import { pdfUploadPolicy, imageUploadPolicy } from '../domain/ContentUploadRules.js'

type Policy = typeof pdfUploadPolicy | typeof imageUploadPolicy

type StagedAsset<A extends ContentAsset> = {
  readonly body: Uint8Array
  readonly mediaType: A['mediaType']
  readonly storedAt: (storageKey: string) => A
}

const confirmAsset = Effect.fn('LearningContent.confirmAsset')(function* <
  A extends ContentAsset,
  E,
  R,
>(
  userId: UserId,
  assetId: ContentAssetId,
  policy: Policy,
  existingAsset: Effect.Effect<Option.Option<A>, InfrastructureError>,
  read: Effect.Effect<StagedAsset<A>, E, R>,
) {
  const transaction = yield* Transaction
  const staffAccountService = yield* StaffAccountService
  const staffActivityService = yield* StaffActivityService
  const fileUploads = yield* FileUploads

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

  const upload = yield* fileUploads.find(assetId)

  if (
    Option.isNone(upload) ||
    upload.value.purpose !== policy.purpose ||
    !isConfirmable(upload.value, yield* DateTime.now)
  ) {
    return yield* new ContentUploadMissing()
  }

  const { body, mediaType, storedAt } = yield* read

  const storageKey = yield* fileUploads.write({
    assetId,
    purpose: policy.purpose,
    ownerId: Option.some(userId),
    mediaType,
    body,
  })

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* recordConfirmation

      const recorded = yield* existingAsset

      if (Option.isSome(recorded)) {
        return recorded.value
      }

      const written = storedAt(storageKey)

      yield* fileUploads.record(written)

      return written
    }),
  )
})

export const confirmContentUpload = Effect.fn('LearningContent.confirmContentUpload')(function* (
  userId: UserId,
  assetId: ContentAssetId,
) {
  yield* requirePermission(userId, imageUploadPolicy.permission)

  const fileStorage = yield* FileStorage

  const { storageKey, ...asset } = yield* confirmAsset(
    userId,
    assetId,
    imageUploadPolicy,
    (yield* StoredFiles).image(assetId),
    (yield* FileUploads).readImage(assetId).pipe(
      Effect.map(({ body, asset }) => ({
        body,
        mediaType: asset.mediaType,
        storedAt: (storageKey: string) => ({ ...asset, storageKey }),
      })),
    ),
  )

  return { ...asset, url: yield* fileStorage.signedGetUrl(storageKey, signedReadLifetime) }
})

export const confirmSourcePdf = Effect.fn('LearningContent.confirmSourcePdf')(function* (
  userId: UserId,
  assetId: ContentAssetId,
) {
  yield* requirePermission(userId, pdfUploadPolicy.permission)

  const asset = yield* confirmAsset(
    userId,
    assetId,
    pdfUploadPolicy,
    (yield* StoredFiles).pdf(assetId),
    (yield* FileUploads).readPdf(assetId).pipe(
      Effect.map(({ body, asset }) => ({
        body,
        mediaType: asset.mediaType,
        storedAt: (storageKey: string) => ({ ...asset, storageKey }),
      })),
    ),
  )

  return { id: asset.id, pageCount: asset.pageCount }
})
