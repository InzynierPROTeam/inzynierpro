import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathResetConflict } from '@inzpro/api-contracts/modules/path-reset/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ResetPathCommand from '../application/ResetPathCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'PathReset', handlers =>
  handlers.handle('ResetPath', ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      ResetPathCommand.execute({
        userId: user.id,
        pathId: params.qualificationPathId,
        expectedVersion: payload.expectedVersion,
      }),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        StaleUserQualificationPath: () => Effect.fail(new PathResetConflict()),
      }),
    ),
  ),
)
