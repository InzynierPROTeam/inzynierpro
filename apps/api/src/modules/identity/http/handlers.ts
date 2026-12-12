import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Auth, authBasePath } from '@inzpro/auth'
import { Effect, Layer, Option } from 'effect'
import { HttpEffect, HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import {
  accountReadLimit,
  limitByClient,
  limitByUser,
  publicReadLimit,
} from '~api/lib/rate-limit.js'
import { readSession } from '~api/middleware/authentication.js'
import { StaffReader } from '~api/modules/staff/application/staff.reader.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'

import { LoginSessionsReader } from '../application/login-sessions.reader.js'
import { LoginSessionsReaderLive } from '../infrastructure/login-sessions.reader.postgres.js'
import { failLoginSessionsRead, failSessionRead } from './errors.js'
import { toLoginSessionDto } from './mappers.js'

export const AuthHttp = Layer.unwrap(
  Effect.gen(function* () {
    const auth = yield* Auth

    return HttpRouter.add('*', `${authBasePath}/*`, HttpEffect.fromWebHandler(auth.handler))
  }),
)

export const IdentityLive = HttpApiBuilder.group(Api, 'Identity', handlers =>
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
        }).pipe(
          Effect.catchTags({
            SchemaError: ({ _tag }) => failSessionRead({ _tag }),
            StaffReadError: failSessionRead,
          }),
        ),
      )
      .handle('GetLoginSessions', ({ query }) =>
        Effect.gen(function* () {
          yield* limitByUser(accountReadLimit)
          const user = yield* CurrentUser
          const loginSessionsReader = yield* LoginSessionsReader
          const page = yield* loginSessionsReader.sessions(user.id, query)

          return mapCursorPage(page, toLoginSessionDto)
        }).pipe(
          Effect.catchTags({
            LoginSessionsReadError: failLoginSessionsRead,
            InvalidCursor: () => invalidCursor,
          }),
        ),
      )
  }),
)

export const IdentityRequestServices = Layer.mergeAll(LoginSessionsReaderLive, StaffReaderLive)
