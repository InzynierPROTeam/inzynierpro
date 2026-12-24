import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { confirmContentUpload } from '~backend/modules/learning-content/application/ConfirmContentUploadCommand.js'
import { requestContentUpload } from '~backend/modules/learning-content/application/RequestContentUploadCommand.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { contentUploadNotFound, contentUploadRejected } from './ContentAssetsErrors.js'
import { toContentUploadDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ContentAssets', handlers =>
  handlers
    .handle('RequestContentUpload', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => requestContentUpload(user.id, payload)),
        Effect.map(toContentUploadDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ConfirmContentUpload', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => confirmContentUpload(user.id, params.assetId)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ContentUploadNotFound: () => contentUploadNotFound,
          ContentUploadRejected: ({ reason }) => contentUploadRejected(reason),
        }),
      ),
    ),
)
