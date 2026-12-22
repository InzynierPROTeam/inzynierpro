import { Api } from '@inzpro/api-contracts/api'
import { Context, Effect, Option, Redacted } from 'effect'
import { Mac } from 'effect/crypto'
import { HttpServerRequest } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import { adminBootstrapLimit, limitByClient } from '~backend/runtime/http/RateLimit.js'

import { bootstrapStaff } from '../application/BootstrapStaffCommand.js'
import {
  failStaffRead,
  failStaffWrite,
  staffAccountNotFound,
  staffBootstrapClosed,
  staffBootstrapTokenInvalid,
  staffBootstrapUnavailable,
} from './Errors.js'

export const AdminBootstrapToken = Context.Reference<Option.Option<Redacted.Redacted>>(
  'api/modules/staff/AdminBootstrapToken',
  { defaultValue: Option.none },
)

const isBearerOf = (authorization: string | undefined, token: Redacted.Redacted) => {
  const encoder = new TextEncoder()

  return Mac.timingSafeEqual(
    encoder.encode(authorization ?? ''),
    encoder.encode(`Bearer ${Redacted.value(token)}`),
  )
}

export const layer = HttpApiBuilder.group(Api, 'StaffBootstrap', handlers =>
  handlers.handle('BootstrapStaff', ({ payload }) =>
    Effect.gen(function* () {
      const token = yield* AdminBootstrapToken

      if (Option.isNone(token)) {
        return yield* staffBootstrapUnavailable
      }

      yield* limitByClient(adminBootstrapLimit)

      const request = yield* HttpServerRequest.HttpServerRequest

      if (!isBearerOf(request.headers.authorization, token.value)) {
        return yield* staffBootstrapTokenInvalid
      }

      return yield* bootstrapStaff(payload.email)
    }).pipe(
      Effect.catchTags({
        StaffAccountMissing: () => staffAccountNotFound,
        StaffAlreadyBootstrapped: () => staffBootstrapClosed,
        StaffReadError: failStaffRead,
        StaffWriteError: failStaffWrite,
        TransactionError: failTransaction,
      }),
    ),
  ),
)
