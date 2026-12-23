import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  ByteSize,
  ContentAssetMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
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
  const staffChanges = yield* StaffChanges

  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, permission))

  const transaction = yield* Transaction
  const fileUploads = yield* FileUploads

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffChanges.lockAccess
      yield* StaffAccess.use(staffAccess => staffAccess.require(userId, permission))

      const upload = yield* fileUploads.request({ purpose, ownerId: userId, mediaType, size })

      yield* staffChanges.record({
        actorId: userId,
        operation: request,
        resourceId: upload.assetId,
      })

      return upload
    }),
  )
})
