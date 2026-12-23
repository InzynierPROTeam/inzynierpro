import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  ByteSize,
  ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'

import { imageUploadPolicy } from '../domain/ContentUploadRules.js'

export type ContentUploadRequest = {
  readonly mediaType: ImageMediaType
  readonly size: ByteSize
}

export const requestContentUpload = Effect.fn('LearningContent.requestContentUpload')(function* (
  userId: UserId,
  { mediaType, size }: ContentUploadRequest,
) {
  const { purpose, permission, request } = imageUploadPolicy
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
