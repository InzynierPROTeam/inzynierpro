import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { HttpServerRequest } from 'effect/http'

import { readSession } from './Authentication.js'

const email = 'learner@example.test'

const unreadableSession = {
  headers: new Headers(),
  response: { session: { id: 'session' }, user: { email, image: null } },
}

// SAFETY: readSession calls only getSession, and this double returns a session the contract rejects.
const auth = { api: { getSession: async () => unreadableSession } } as never

describe('readSession', () => {
  it.effect('keeps the account out of the failure of a session it cannot read', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        readSession(auth).pipe(
          Effect.provideService(
            HttpServerRequest.HttpServerRequest,
            HttpServerRequest.fromWeb(new Request('http://localhost/api')),
          ),
        ),
      )

      expect(error).toMatchObject({ service: 'Authentication', cause: 'SchemaError' })
      expect(JSON.stringify(error)).not.toContain(email)
    }),
  )
})
