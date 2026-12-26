import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  ByteSize,
  ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'

import * as ContentImagePolicy from '../domain/ContentImagePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly mediaType: ImageMediaType
  readonly size: ByteSize
}

export const execute = Effect.fn('LearningContent.RequestContentUploadCommand.execute')(function* (
  input: Input,
) {
  const { actorId: userId, mediaType, size } = input
  const { purpose, permission, request } = ContentImagePolicy.imageUploadPolicy
  const staffChanges = yield* StaffChanges
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(userId, permission)

  const transaction = yield* Transaction
  const fileUploads = yield* FileUploads

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffChanges.lockAccess
      yield* staffAccess.require(userId, permission)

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
