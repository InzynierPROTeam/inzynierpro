import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ByteSize,
  type ContentAssetId,
  maxImageUploadSize,
  missingUploadRejection,
  tooLargeRejection,
  unsupportedTypeRejection,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { confirmContentUploadOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'

import {
  contentAssetKey,
  isConfirmable,
  readImageDetails,
  stagedUploadKey,
} from '../domain/content-upload.rules.js'
import { ContentUploadMissing, ContentUploadRejected } from '../domain/errors.js'
import { ContentAssetReader } from './content-asset.reader.js'
import { ContentUploadReader } from './content-upload.reader.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { FileStorage, signedReadLifetime } from './file-storage.port.js'
import { LearningContentRepository } from './learning-content.repository.js'

const readStagedImage = Effect.fn('LearningContent.readStagedImage')(function* (
  assetId: ContentAssetId,
) {
  const fileStorage = yield* FileStorage
  const key = stagedUploadKey(assetId)
  const storedSize = yield* fileStorage.storedSize(key)

  if (Option.isNone(storedSize)) {
    return yield* new ContentUploadRejected({ reason: missingUploadRejection })
  }

  if (storedSize.value > maxImageUploadSize) {
    return yield* new ContentUploadRejected({ reason: tooLargeRejection })
  }

  const body = yield* fileStorage.read(key)
  const details = readImageDetails(body)

  if (Option.isNone(details)) {
    return yield* new ContentUploadRejected({ reason: unsupportedTypeRejection })
  }

  return { body, asset: { id: assetId, size: ByteSize.make(body.byteLength), ...details.value } }
})

const recordStagedImage = Effect.fn('LearningContent.recordStagedImage')(function* (
  userId: UserId,
  assetId: ContentAssetId,
) {
  const contentAssetReader = yield* ContentAssetReader
  const contentUploadReader = yield* ContentUploadReader
  const contentUploadRepository = yield* ContentUploadRepository
  const learningContentRepository = yield* LearningContentRepository
  const fileStorage = yield* FileStorage
  const transaction = yield* Transaction
  const staffAccountService = yield* StaffAccountService
  const staffActivityService = yield* StaffActivityService

  const recordConfirmation = Effect.gen(function* () {
    yield* staffAccountService.lockManagement
    yield* requirePermission(userId, contentEditPermission)
    yield* staffActivityService.record({
      actorId: userId,
      operation: confirmContentUploadOperation,
      resourceId: assetId,
    })
  })

  const existing = yield* contentAssetReader.image(assetId)

  if (Option.isSome(existing)) {
    yield* transaction.run(recordConfirmation)

    return existing.value
  }

  const upload = yield* contentUploadReader.find(assetId)

  if (Option.isNone(upload) || !isConfirmable(upload.value, yield* DateTime.now)) {
    return yield* new ContentUploadMissing()
  }

  const { body, asset } = yield* readStagedImage(assetId)
  const storageKey = contentAssetKey(assetId)

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* recordConfirmation
      yield* contentUploadRepository.lock(assetId)

      const recorded = yield* contentAssetReader.image(assetId)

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
  yield* requirePermission(userId, contentEditPermission)

  const fileStorage = yield* FileStorage

  const url = yield* fileStorage.signedGetUrl(contentAssetKey(assetId), signedReadLifetime)
  const asset = yield* recordStagedImage(userId, assetId)

  return { ...asset, url }
})
