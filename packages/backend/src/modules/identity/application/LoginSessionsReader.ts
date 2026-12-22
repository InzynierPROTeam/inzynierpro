import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { LoginSession } from '../domain/LoginSessionModel.js'

export class LoginSessionsReader extends Context.Service<
  LoginSessionsReader,
  {
    readonly sessions: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<LoginSession>, InfrastructureError | InvalidCursor>
  }
>()('api/modules/identity/LoginSessionsReader') {}
