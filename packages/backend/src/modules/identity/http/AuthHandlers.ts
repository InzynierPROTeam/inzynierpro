import { Auth, authBasePath } from '@inzpro/auth'
import { mcpPath } from '@inzpro/domain/modules/identity/oauth'
import { Effect } from 'effect'
import { HttpRouter } from 'effect/http'
import * as BoundedWebHandler from '~backend/runtime/http/BoundedWebHandler.js'

const discoveryPaths = [
  '/.well-known/oauth-protected-resource',
  `/.well-known/oauth-protected-resource${mcpPath}`,
  `/.well-known/oauth-authorization-server${authBasePath}`,
] as const

export const layer = HttpRouter.use(
  Effect.fnUntraced(function* (router: HttpRouter.HttpRouter) {
    const auth = yield* Auth
    const handler = BoundedWebHandler.fromBoundedWebHandler(auth.handler)

    yield* router.add('*', `${authBasePath}/*`, handler)
    yield* Effect.forEach(discoveryPaths, path => router.add('GET', path, handler), {
      discard: true,
    })
  }),
)
