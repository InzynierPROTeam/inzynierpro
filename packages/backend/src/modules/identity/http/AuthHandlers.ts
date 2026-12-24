import { Auth, authBasePath } from '@inzpro/auth'
import { Effect, Layer } from 'effect'
import { HttpRouter } from 'effect/http'
import * as BoundedWebHandler from '~backend/runtime/http/BoundedWebHandler.js'

export const layer = Layer.unwrap(
  Effect.gen(function* () {
    const auth = yield* Auth

    return HttpRouter.add(
      '*',
      `${authBasePath}/*`,
      BoundedWebHandler.fromBoundedWebHandler(auth.handler),
    )
  }),
)
