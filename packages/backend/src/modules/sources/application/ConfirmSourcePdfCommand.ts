import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type ContentAssetId,
  pdfMediaType,
  sourcePdfUpload,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { confirmSourcePdfOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { ContentUploadNotFound } from '~backend/runtime/storage/UploadErrors.js'
import { isConfirmable } from '~backend/runtime/storage/UploadRules.js'

type Input = { readonly actorId: UserId; readonly assetId: ContentAssetId }

export const execute = Effect.fn('Sources.ConfirmSourcePdfCommand.execute')(function* ({
  actorId,
  assetId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const staffChanges = yield* StaffChanges
  const storedFiles = yield* StoredFiles
  const fileUploads = yield* FileUploads
  const transaction = yield* Transaction

  const confirmAs = <A, E, R>(confirmation: Effect.Effect<A, E, R>) =>
    transaction.run(
      staffChanges.perform(actorId, sourcesManagePermission, confirmation, () => ({
        operation: confirmSourcePdfOperation,
        resourceId: assetId,
      })),
    )

  yield* staffAccess.require(actorId, sourcesManagePermission)

  const existing = yield* storedFiles.pdf(assetId)

  if (Option.isSome(existing)) {
    return yield* confirmAs(Effect.succeed(existing.value))
  }

  const upload = yield* fileUploads.find(assetId)

  if (
    Option.isNone(upload) ||
    upload.value.purpose !== sourcePdfUpload ||
    !isConfirmable(upload.value, yield* DateTime.now)
  ) {
    return yield* new ContentUploadNotFound()
  }

  const { body, asset } = yield* fileUploads.readPdf(assetId)

  const storageKey = yield* fileUploads.write({
    assetId,
    purpose: sourcePdfUpload,
    ownerId: Option.some(actorId),
    mediaType: pdfMediaType,
    body,
  })

  return yield* confirmAs(
    Effect.gen(function* () {
      const recorded = yield* storedFiles.pdf(assetId)

      if (Option.isSome(recorded)) {
        return recorded.value
      }

      const written = { ...asset, storageKey }

      yield* fileUploads.record(written)

      return written
    }),
  )
})
