import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ContentUploadNotFound,
  ContentUploadRejected,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ConfirmSourcePdfCommand from '../application/ConfirmSourcePdfCommand.js'
import * as RequestSourcePdfCommand from '../application/RequestSourcePdfCommand.js'
import * as SourcePdfResponseMapper from './SourcePdfResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminSourcePdfs', handlers =>
  handlers
    .handle('RequestSourcePdf', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RequestSourcePdfCommand.execute({ actorId: user.id, size: payload.size }),
        ),
        Effect.map(SourcePdfResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ConfirmSourcePdf', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ConfirmSourcePdfCommand.execute({ actorId: user.id, assetId: params.assetId }),
        ),
        Effect.map(SourcePdfResponseMapper.toPdfResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ContentUploadNotFound: () => Effect.fail(new ContentUploadNotFound()),
          ContentUploadRejected: ({ reason }) => Effect.fail(new ContentUploadRejected({ reason })),
        }),
      ),
    ),
)
