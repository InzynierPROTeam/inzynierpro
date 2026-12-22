import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Auth, authBasePath } from '@inzpro/auth'
import { Effect, Layer, Option } from 'effect'
import { HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { StaffReader } from '~backend/modules/staff/application/StaffReader.js'
import { readSession } from '~backend/runtime/http/Authentication.js'
import { fromBoundedWebHandler } from '~backend/runtime/http/BoundedWebHandler.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  limitByClient,
  limitByUser,
  publicReadLimit,
} from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { LoginSessionsReader } from '../application/LoginSessionsReader.js'
import { toLoginSessionDto } from './Mappers.js'

export const AuthHttp = Layer.unwrap(
  Effect.gen(function* () {
    const auth = yield* Auth

    return HttpRouter.add('*', `${authBasePath}/*`, fromBoundedWebHandler(auth.handler))
  }),
)

export const layer = HttpApiBuilder.group(ServerApi, 'Identity', handlers =>
  Effect.gen(function* () {
    const auth = yield* Auth

    return handlers
      .handle('GetCurrentSession', () =>
        Effect.gen(function* () {
          yield* limitByClient(publicReadLimit)

          const session = yield* readSession(auth)

          if (Option.isNone(session)) {
            return null
          }

          const staffReader = yield* StaffReader
          const access = yield* staffReader.accessOf(session.value.user.id)

          return { ...session.value, ...access }
        }),
      )
      .handle('GetLoginSessions', ({ query }) =>
        Effect.gen(function* () {
          yield* limitByUser(accountReadLimit)
          const user = yield* CurrentUser
          const loginSessionsReader = yield* LoginSessionsReader
          const page = yield* loginSessionsReader.sessions(user.id, query)

          return mapCursorPage(page, toLoginSessionDto)
        }).pipe(Effect.catchTags({ InvalidCursor: () => invalidCursor })),
      )
  }),
)
