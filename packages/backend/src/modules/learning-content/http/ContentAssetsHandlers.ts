import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { confirmContentUpload } from '~backend/modules/learning-content/application/ConfirmContentUploadCommand.js'
import { requestContentUpload } from '~backend/modules/learning-content/application/RequestContentUploadCommand.js'
import { staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { contentUploadNotFound, contentUploadRejected } from './ContentAssetsErrors.js'
import { toContentUploadDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ContentAssets', handlers =>
  handlers
    .handle('RequestContentUpload', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => requestContentUpload(user.id, payload)),
        Effect.map(toContentUploadDto),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ConfirmContentUpload', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => confirmContentUpload(user.id, params.assetId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          ContentUploadMissing: () => contentUploadNotFound,
          ContentUploadRejected: ({ reason }) => contentUploadRejected(reason),
        }),
      ),
    ),
)
