import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  ByteSize,
  ContentAssetMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { requirePermission } from '~backend/modules/staff/application/StaffAccessPolicy.js'
import { StaffAccountService } from '~backend/modules/staff/application/StaffAccountService.js'
import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'

import { uploadPolicy } from '../domain/ContentUploadRules.js'

export type ContentUploadRequest = {
  readonly mediaType: ContentAssetMediaType
  readonly size: ByteSize
}

export const requestContentUpload = Effect.fn('LearningContent.requestContentUpload')(function* (
  userId: UserId,
  { mediaType, size }: ContentUploadRequest,
) {
  const { purpose, permission, request } = uploadPolicy(mediaType)
  const staffAccountService = yield* StaffAccountService
  const staffActivityService = yield* StaffActivityService

  yield* requirePermission(userId, permission)

  const transaction = yield* Transaction
  const fileUploads = yield* FileUploads

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffAccountService.lockManagement
      yield* requirePermission(userId, permission)

      const upload = yield* fileUploads.request({ purpose, ownerId: userId, mediaType, size })

      yield* staffActivityService.record({
        actorId: userId,
        operation: request,
        resourceId: upload.assetId,
      })

      return upload
    }),
  )
})
