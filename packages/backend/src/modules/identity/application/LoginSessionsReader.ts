import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { CursorPage, CursorPageRequest, InvalidCursor } from '~api/lib/cursor-pagination.js'

import type { LoginSession } from '../domain/login-session.model.js'
import type { LoginSessionsReadError } from './errors.js'

export class LoginSessionsReader extends Context.Service<
  LoginSessionsReader,
  {
    readonly sessions: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<LoginSession>, LoginSessionsReadError | InvalidCursor>
  }
>()('api/modules/identity/LoginSessionsReader') {}
