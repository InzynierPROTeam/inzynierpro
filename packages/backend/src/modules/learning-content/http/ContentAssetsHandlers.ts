import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ContentUploadNotFound,
  ContentUploadRejected,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ConfirmContentUploadCommand from '../application/ConfirmContentUploadCommand.js'
import * as RequestContentUploadCommand from '../application/RequestContentUploadCommand.js'
import * as LearningContentResponseMapper from './LearningContentResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ContentAssets', handlers =>
  handlers
    .handle('RequestContentUpload', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RequestContentUploadCommand.execute({ actorId: user.id, ...payload }),
        ),
        Effect.map(LearningContentResponseMapper.toContentUploadResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ConfirmContentUpload', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ConfirmContentUploadCommand.execute({ actorId: user.id, assetId: params.assetId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ContentUploadNotFound: () => Effect.fail(new ContentUploadNotFound()),
          ContentUploadRejected: ({ reason }) => Effect.fail(new ContentUploadRejected({ reason })),
        }),
      ),
    ),
)
