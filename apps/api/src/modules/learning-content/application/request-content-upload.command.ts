import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type ByteSize,
  ContentAssetId,
  type ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { requestContentUploadOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffRepository } from '~api/modules/staff/application/staff.repository.js'

import type { IssuedContentUpload } from '../domain/content-upload.model.js'
import { stagedUploadKey, uploadUrlLifetime } from '../domain/content-upload.rules.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { FileStorage } from './file-storage.service.js'

export type ContentUploadRequest = {
  readonly mediaType: ImageMediaType
  readonly size: ByteSize
}

export const requestContentUpload = Effect.fn('LearningContent.requestContentUpload')(function* (
  userId: UserId,
  { mediaType, size }: ContentUploadRequest,
) {
  yield* requirePermission(userId, contentEditPermission)

  const contentUploadRepository = yield* ContentUploadRepository
  const fileStorage = yield* FileStorage

  const assetId = ContentAssetId.make(crypto.randomUUID())
  const createdAt = yield* DateTime.now

  const transaction = yield* Transaction
  const staffRepository = yield* StaffRepository

  const uploadUrl = yield* fileStorage.signedPutUrl(
    { key: stagedUploadKey(assetId), mediaType, size },
    uploadUrlLifetime,
  )

  yield* transaction.run(
    Effect.gen(function* () {
      yield* staffRepository.lockStaffManagement
      yield* requirePermission(userId, contentEditPermission)
      yield* contentUploadRepository.create({ id: assetId, createdAt })
      yield* staffRepository.recordActivity({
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
