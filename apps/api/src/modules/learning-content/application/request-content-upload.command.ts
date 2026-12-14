import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type ByteSize,
  ContentAssetId,
  type ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { requestContentUploadOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'

import type { IssuedContentUpload } from '../domain/content-upload.model.js'
import { stagedUploadKey, uploadUrlLifetime } from '../domain/content-upload.rules.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { FileStorage } from './file-storage.port.js'

export type ContentUploadRequest = {
  readonly mediaType: ImageMediaType
  readonly size: ByteSize
}

export const requestContentUpload = Effect.fn('LearningContent.requestContentUpload')(function* (
  userId: UserId,
  { mediaType, size }: ContentUploadRequest,
) {
  const staffAccountService = yield* StaffAccountService
  const staffActivityService = yield* StaffActivityService

  yield* requirePermission(userId, contentEditPermission)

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
      yield* requirePermission(userId, contentEditPermission)
      yield* contentUploadRepository.create({ id: assetId, createdAt })
      yield* staffActivityService.record({
        actorId: userId,
        operation: requestContentUploadOperation,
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
