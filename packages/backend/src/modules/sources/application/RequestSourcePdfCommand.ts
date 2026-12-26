import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type ByteSize,
  pdfMediaType,
  sourcePdfUpload,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { requestSourcePdfOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'

type Input = { readonly actorId: UserId; readonly size: ByteSize }

export const execute = Effect.fn('Sources.RequestSourcePdfCommand.execute')(function* ({
  actorId,
  size,
}: Input) {
  const staffAccess = yield* StaffAccess
  const staffChanges = yield* StaffChanges
  const fileUploads = yield* FileUploads
  const transaction = yield* Transaction

  yield* staffAccess.require(actorId, sourcesManagePermission)

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      sourcesManagePermission,
      fileUploads.request({
        purpose: sourcePdfUpload,
        ownerId: actorId,
        mediaType: pdfMediaType,
        size,
      }),
      upload => ({ operation: requestSourcePdfOperation, resourceId: upload.assetId }),
    ),
  )
})
