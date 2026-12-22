import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type ByteSize,
  ContentAssetId,
  type ContentAssetMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { requirePermission } from '~backend/modules/staff/application/StaffAccessPolicy.js'
import { StaffAccountService } from '~backend/modules/staff/application/StaffAccountService.js'
import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'

import type { IssuedContentUpload } from '../domain/ContentUploadModel.js'
import { uploadPolicy, stagedUploadKey, uploadUrlLifetime } from '../domain/ContentUploadRules.js'
import { ContentUploadRepository } from './ContentUploadRepository.js'
import { FileStorage } from './FileStorageService.js'

export type ContentUploadRequest = {
  readonly mediaType: ContentAssetMediaType
  readonly size: ByteSize
}

export const requestContentUpload = Effect.fn('LearningContent.requestContentUpload')(function* (
  userId: UserId,
  { mediaType, size }: ContentUploadRequest,
) {
  const { permission, request } = uploadPolicy(mediaType)
  const staffAccountService = yield* StaffAccountService
  const staffActivityService = yield* StaffActivityService

  yield* requirePermission(userId, permission)

  const contentUploadRepository = yield* ContentUploadRepository
  const fileStorage = yield* FileStorage

  const secureRandom = yield* SecureRandom.SecureRandom
  const assetId = ContentAssetId.make(yield* secureRandom.uuidV7())
  const createdAt = yield* DateTime.now

  const transaction = yield* Transaction

  const uploadUrl = yield* fileStorage.signedPutUrl(
    { key: stagedUploadKey(assetId), mediaType, size },
    uploadUrlLifetime,
  )

  yield* transaction.run(
    Effect.gen(function* () {
      yield* staffAccountService.lockManagement
      yield* requirePermission(userId, permission)
      yield* contentUploadRepository.create({ id: assetId, mediaType, createdAt })
      yield* staffActivityService.record({
        actorId: userId,
        operation: request,
        resourceId: assetId,
      })
    }),
  )

  return {
    assetId,
    uploadUrl,
    expiresAt: DateTime.addDuration(createdAt, uploadUrlLifetime),
  } satisfies IssuedContentUpload
})
