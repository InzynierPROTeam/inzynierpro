import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import { confirmContentUpload } from '~api/modules/learning-content/application/confirm-content-upload.command.js'
import { requestContentUpload } from '~api/modules/learning-content/application/request-content-upload.command.js'
import {
  failStaffWrite,
  failStaffRead,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'

import {
  contentUploadNotFound,
  contentUploadRejected,
  failContentUploadRead,
  failContentUploadStorage,
  failContentUploadWrite,
} from './content-assets.errors.js'
import { toContentUploadDto } from './mappers.js'

export const layer = HttpApiBuilder.group(Api, 'ContentAssets', handlers =>
  handlers
    .handle('RequestContentUpload', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => requestContentUpload(user.id, payload)),
        Effect.map(toContentUploadDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failContentUploadWrite,
          FileStorageError: failContentUploadStorage,
        }),
      ),
    )
    .handle('ConfirmContentUpload', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => confirmContentUpload(user.id, params.assetId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          ContentUploadMissing: () => contentUploadNotFound,
          ContentUploadRejected: ({ reason }) => contentUploadRejected(reason),
          LearningContentReadError: failContentUploadRead,
          LearningContentWriteError: failContentUploadWrite,
          FileStorageError: failContentUploadStorage,
          TransactionError: failTransaction,
        }),
      ),
    ),
)
