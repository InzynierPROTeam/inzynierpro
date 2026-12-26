import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Option } from 'effect'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { ContentUploadNotFound } from '~backend/runtime/storage/UploadErrors.js'
import { isConfirmable } from '~backend/runtime/storage/UploadRules.js'

import * as ContentImagePolicy from '../domain/ContentImagePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly assetId: ContentAssetId
}

export const execute = Effect.fn('LearningContent.ConfirmContentUploadCommand.execute')(function* (
  input: Input,
) {
  const { actorId: userId, assetId } = input
  const { purpose, permission, confirm } = ContentImagePolicy.imageUploadPolicy
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const staffAccess = yield* StaffAccess
  const storedFiles = yield* StoredFiles
  const fileUploads = yield* FileUploads
  const fileStorage = yield* FileStorage

  yield* staffAccess.require(userId, permission)

  const confirmAs = <A, E, R>(confirmation: Effect.Effect<A, E, R>) =>
    transaction.run(
      staffChanges.perform(userId, permission, confirmation, () => ({
        operation: confirm,
        resourceId: assetId,
      })),
    )

  const confirmedImage = Effect.gen(function* () {
    const existing = yield* storedFiles.image(assetId)

    if (Option.isSome(existing)) {
      return yield* confirmAs(Effect.succeed(existing.value))
    }

    const upload = yield* fileUploads.find(assetId)

    if (
      Option.isNone(upload) ||
      upload.value.purpose !== purpose ||
      !isConfirmable(upload.value, yield* DateTime.now)
    ) {
      return yield* new ContentUploadNotFound()
    }

    const { body, asset } = yield* fileUploads.readImage(assetId)

    const storageKey = yield* fileUploads.write({
      assetId,
      purpose,
      ownerId: Option.some(userId),
      mediaType: asset.mediaType,
      body,
    })

    return yield* confirmAs(
      Effect.gen(function* () {
        const recorded = yield* storedFiles.image(assetId)

        if (Option.isSome(recorded)) {
          return recorded.value
        }

        const written = { ...asset, storageKey }

        yield* fileUploads.record(written)

        return written
      }),
    )
  })

  const { storageKey, ...asset } = yield* confirmedImage

  return { ...asset, url: yield* fileStorage.signedGetUrl(storageKey, signedReadLifetime) }
})
