import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Auth } from '@inzpro/auth'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { readSession } from '~backend/runtime/http/Authentication.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { LoginSessionReader } from '../application/ports/LoginSessionReader.js'
import * as LoginSessionResponseMapper from './LoginSessionResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Identity', handlers =>
  Effect.gen(function* () {
    const auth = yield* Auth

    return handlers
      .handle('GetCurrentSession', () =>
        Effect.gen(function* () {
          const session = yield* readSession(auth)

          if (Option.isNone(session)) {
            return null
          }

          const staffAccess = yield* StaffAccess
          const access = yield* staffAccess.accessOf(session.value.user.id)

          return { ...session.value, ...access }
        }),
      )
      .handle('GetLoginSessions', ({ query }) =>
        Effect.gen(function* () {
          const currentUser = yield* CurrentUser
          const loginSessionReader = yield* LoginSessionReader
          const page = yield* loginSessionReader.sessions(currentUser.id, query)

          return mapCursorPage(page, LoginSessionResponseMapper.toResponse)
        }).pipe(Effect.catchTags({ InvalidCursor: () => invalidCursor })),
      )
  }),
)
