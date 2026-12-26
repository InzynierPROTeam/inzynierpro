import { describe, expect, it } from '@effect/vitest'
import { Authentication } from '@inzpro/api-contracts/middleware/authentication/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { Auth } from '@inzpro/auth'
import { Effect, Layer } from 'effect'
import { HttpServer } from 'effect/http'
import {
  HttpApi,
  HttpApiBuilder,
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiTest,
} from 'effect/http-api'

import * as AuthenticationMiddleware from './Authentication.js'

const unreadableSession = {
  headers: new Headers(),
  response: {
    session: { id: 'session' },
    user: { email: 'learner@example.test', image: null },
  },
}

// SAFETY: the middleware calls only getSession, and this double returns a session the contract rejects.
const auth = { api: { getSession: async () => unreadableSession } } as never

const ProbeApi = HttpApi.make('probe').add(
  HttpApiGroup.make('Probe').add(HttpApiEndpoint.get('Read', '/probe')).middleware(Authentication),
)

const probe = HttpApiBuilder.group(ProbeApi, 'Probe', handlers =>
  handlers.handle('Read', () => Effect.void),
)

describe('Authentication', () => {
  it.effect('asks to sign in again when the stored session cannot be read', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.gen(function* () {
        const client = yield* HttpApiTest.groups(ProbeApi, ['Probe'])

        return yield* Effect.flip(client.Probe.Read())
      }).pipe(
        Effect.scoped,
        Effect.provide(
          Layer.mergeAll(
            probe.pipe(
              Layer.provideMerge(AuthenticationMiddleware.layer),
              Layer.provide(Layer.succeed(Auth, auth)),
            ),
            HttpServer.layerServices,
          ),
        ),
      )

      expect(failure).toEqual(new Unauthenticated())
    }),
  )
})
