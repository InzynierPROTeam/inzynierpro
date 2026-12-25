import { expect } from '@effect/vitest'
import { Auth, type BetterAuth } from '@inzpro/auth'
import { make as makeRedis, Redis } from '@inzpro/redis'
import { Effect, Layer, type Redacted } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { authOnTestServicesUsing } from './AuthOnTestServices.js'
import { cachedSecondsLeft, makeSessionDueForRenewal } from './CachedSessions.js'
import { type Device, signInAgain } from './Devices.js'

const cookiesOf = ({ jar }: Pick<Device, 'jar'>) =>
  new Headers({ cookie: [...jar.cookies].map(([name, value]) => `${name}=${value}`).join('; ') })

const orderedRenewalWrite = (token: string) => {
  const reached = Promise.withResolvers<void>()
  const removed = Promise.withResolvers<void>()
  const written = Promise.withResolvers<void>()

  const redis = (url: Redacted.Redacted) =>
    Layer.effect(
      Redis,
      Effect.map(makeRedis({ url }), client => {
        const held = {
          get: (key: string) => client.get(key),
          set: async (...[key, value, options]: Parameters<typeof client.set>) => {
            if (key !== token) {
              return client.set(key, value, options)
            }

            reached.resolve()
            await removed.promise

            const reply = await client.set(key, value, options)

            written.resolve()

            return reply
          },
          del: async (key: string) => {
            const reply = await client.del(key)

            if (key === token) {
              removed.resolve()
              await written.promise
            }

            return reply
          },
          getDel: (key: string) => client.getDel(key),
          eval: (...args: Parameters<typeof client.eval>) => client.eval(...args),
        }

        // SAFETY: the auth layer calls only these commands.
        return held as never
      }),
    )

  return { redis, reached: reached.promise }
}

type Devices = {
  readonly renewing: Headers
  readonly other: Headers
  readonly token: string
}

const revocations: ReadonlyArray<{
  readonly name: string
  readonly revoke: (auth: BetterAuth, devices: Devices) => Promise<object>
}> = [
  { name: 'sign-out', revoke: (auth, { renewing }) => auth.api.signOut({ headers: renewing }) },
  {
    name: 'revoking it',
    revoke: (auth, { other, token }) => auth.api.revokeSession({ headers: other, body: { token } }),
  },
  {
    name: 'revoking the others',
    revoke: (auth, { other }) => auth.api.revokeOtherSessions({ headers: other }),
  },
]

integration('session revocation', shared => {
  shared.layer(Layer.empty)(it => {
    it.effect.each(revocations)('leaves nothing cached after $name', ({ revoke }) =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor
        const token = yield* makeSessionDueForRenewal(visitor.userId)
        const second = yield* signInAgain(visitor.email, 'Second device')
        const { redis, reached } = orderedRenewalWrite(token)

        yield* Effect.gen(function* () {
          const auth = yield* Auth
          const renewal = auth.api.getSession({ headers: cookiesOf(visitor) }).catch(() => null)

          yield* Effect.promise(() => reached)
          yield* Effect.promise(() =>
            revoke(auth, { renewing: cookiesOf(visitor), other: cookiesOf(second), token }),
          )
          yield* Effect.promise(() => renewal)
        }).pipe(Effect.provide(authOnTestServicesUsing(redis)))

        expect(yield* cachedSecondsLeft(token)).toBe(-2)
      }),
    )
  })
})
