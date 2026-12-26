import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { LoginSession } from '../../domain/LoginSession.js'

export class LoginSessionReader extends Context.Service<
  LoginSessionReader,
  {
    readonly sessions: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<LoginSession>, InfrastructureError | InvalidCursor>
  }
>()('backend/identity/LoginSessionReader') {}
