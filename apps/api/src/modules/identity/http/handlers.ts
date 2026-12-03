import { Api } from '@inzpro/api-contracts/api'
import { Auth, authBasePath } from '@inzpro/auth'
import { Effect, Layer, Option } from 'effect'
import { HttpEffect, HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { limitByClient, publicReadLimit } from '~api/lib/rate-limit.js'
import { readSession } from '~api/middleware/authentication.js'

import { failSessionRead } from './errors.js'

export const AuthHttp = Layer.unwrap(
  Effect.gen(function* () {
    const auth = yield* Auth

    return HttpRouter.add('*', `${authBasePath}/*`, HttpEffect.fromWebHandler(auth.handler))
  }),
)

export const IdentityLive = HttpApiBuilder.group(Api, 'Identity', handlers =>
  Effect.gen(function* () {
    const auth = yield* Auth

    return handlers.handle('GetCurrentSession', () =>
      Effect.gen(function* () {
        yield* limitByClient(publicReadLimit)

        const user = yield* readSession(auth).pipe(
          Effect.catchTag('SchemaError', ({ _tag }) => failSessionRead({ _tag })),
        )

        return Option.getOrNull(Option.map(user, user => ({ user })))
      }),
    )
  }),
)
