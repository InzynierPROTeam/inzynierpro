import {
  StaffAccountNotFound,
  StaffBootstrapClosed,
  StaffBootstrapTokenInvalid,
} from '@inzpro/api-contracts/modules/staff/errors'
import { RouteNotFound } from '@inzpro/api-contracts/utils/api-error'
import { Context, Effect, Option, Redacted } from 'effect'
import { Mac } from 'effect/crypto'
import { HttpServerRequest } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as BootstrapStaffCommand from '../application/BootstrapStaffCommand.js'

export const AdminBootstrapToken = Context.Reference<Option.Option<Redacted.Redacted>>(
  'backend/staff/AdminBootstrapToken',
  { defaultValue: Option.none },
)

const isBearerOf = (authorization: string | undefined, token: Redacted.Redacted) => {
  const encoder = new TextEncoder()

  return Mac.timingSafeEqual(
    encoder.encode(authorization ?? ''),
    encoder.encode(`Bearer ${Redacted.value(token)}`),
  )
}

export const layer = HttpApiBuilder.group(ServerApi, 'StaffBootstrap', handlers =>
  handlers.handle('BootstrapStaff', ({ payload }) =>
    Effect.gen(function* () {
      const adminBootstrapToken = yield* AdminBootstrapToken

      if (Option.isNone(adminBootstrapToken)) {
        return yield* new RouteNotFound()
      }

      const httpServerRequest = yield* HttpServerRequest.HttpServerRequest

      if (!isBearerOf(httpServerRequest.headers.authorization, adminBootstrapToken.value)) {
        return yield* new StaffBootstrapTokenInvalid()
      }

      return yield* BootstrapStaffCommand.execute(payload.email)
    }).pipe(
      Effect.catchTags({
        StaffAccountNotFound: () => Effect.fail(new StaffAccountNotFound()),
        StaffAlreadyBootstrapped: () => Effect.fail(new StaffBootstrapClosed()),
      }),
    ),
  ),
)
