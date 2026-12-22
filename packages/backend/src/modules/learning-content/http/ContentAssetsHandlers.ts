import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import { confirmContentUpload } from '~backend/modules/learning-content/application/ConfirmContentUploadCommand.js'
import { requestContentUpload } from '~backend/modules/learning-content/application/RequestContentUploadCommand.js'
import {
  failStaffWrite,
  failStaffRead,
  staffPermissionRequired,
} from '~backend/modules/staff/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

import {
  contentUploadNotFound,
  contentUploadRejected,
  failContentUploadRead,
  failContentUploadStorage,
  failContentUploadWrite,
} from './ContentAssetsErrors.js'
import { toContentUploadDto } from './Mappers.js'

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
