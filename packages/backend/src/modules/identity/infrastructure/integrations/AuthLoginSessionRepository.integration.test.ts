import { describe, expect, it } from '@effect/vitest'
import { Auth } from '@inzpro/auth'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { LoginSessionRepository } from '../../application/ports/LoginSessionRepository.js'
import { authOnTestServices } from '../../testing/AuthOnTestServices.js'
import { currentSession, signInAgain } from '../../testing/Devices.js'
import * as AuthLoginSessionRepository from './AuthLoginSessionRepository.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000009')

const authFailing = (failures: number) => {
  const revoked: Array<string> = []
  let remaining = failures

  const deleteUserSessions = async (id: string) => {
    if (remaining-- > 0) {
      throw new Error('unavailable')
    }

    revoked.push(id)
  }

  const context = Promise.resolve({ internalAdapter: { deleteUserSessions } })
  // SAFETY: the adapter reads only internalAdapter.deleteUserSessions from the auth context.
  const auth = { $context: context } as never
  const layer = AuthLoginSessionRepository.layer.pipe(Layer.provide(Layer.succeed(Auth, auth)))

  return { revoked, layer }
}

const revokeAll = LoginSessionRepository.use(repository => repository.revokeAll(userId))

describe('AuthLoginSessionRepository retries', () => {
  it.live('tries a failed revocation again', () => {
    const { revoked, layer } = authFailing(2)

    return Effect.gen(function* () {
      yield* revokeAll

      expect(revoked).toEqual([userId])
    }).pipe(Effect.provide(layer))
  })

  it.live('gives up after the third failure', () => {
    const { revoked, layer } = authFailing(3)

    return Effect.gen(function* () {
      const error = yield* Effect.flip(revokeAll)

      expect(error.service).toBe('LoginSessionRepository')
      expect(revoked).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})

integration('AuthLoginSessionRepository', shared => {
  shared.layer(AuthLoginSessionRepository.layer.pipe(Layer.provide(authOnTestServices)))(it => {
    it.effect('signs one account out on every device and nobody else', () =>
      Effect.gen(function* () {
        const loginSessionRepository = yield* LoginSessionRepository
        const leaving = yield* signedInVisitor
        const second = yield* signInAgain(leaving.email, 'Second device')
        const stranger = yield* signedInVisitor

        yield* loginSessionRepository.revokeAll(leaving.userId)

        expect(yield* currentSession(leaving)).toBeNull()
        expect(yield* currentSession(second)).toBeNull()
        expect(yield* currentSession(stranger)).not.toBeNull()
      }),
    )
  })
})
