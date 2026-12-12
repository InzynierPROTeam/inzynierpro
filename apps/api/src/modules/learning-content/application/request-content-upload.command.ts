import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type ByteSize,
  ContentAssetId,
  type ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect } from 'effect'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'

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

  yield* contentUploadRepository.create({ id: assetId, createdAt })

  const uploadUrl = yield* fileStorage.signedPutUrl(
    { key: stagedUploadKey(assetId), mediaType, size },
    uploadUrlLifetime,
  )

  return {
    assetId,
    uploadUrl,
    expiresAt: DateTime.addDuration(createdAt, uploadUrlLifetime),
  } satisfies IssuedContentUpload
})
