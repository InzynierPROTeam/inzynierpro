import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { resetPath } from '~backend/modules/path-reset/application/ResetPathCommand.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { staleUserQualificationPath } from './Errors.js'

export const layer = HttpApiBuilder.group(ServerApi, 'PathReset', handlers =>
  handlers.handle('ResetPath', ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      resetPath(user.id, params.qualificationPathId, payload.expectedVersion),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StaleUserQualificationPath: () => staleUserQualificationPath,
      }),
    ),
  ),
)
