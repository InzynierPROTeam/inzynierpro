import { describe, expect, it } from '@effect/vitest'
import { Auth } from '@inzpro/auth'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'

import { AccountSessions } from '../application/AccountSessionsService.js'
import * as AccountSessionsAuth from './AuthAccountSessionsService.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000009')

const authFailing = (failures: number) => {
  const revoked: string[] = []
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
  const layer = AccountSessionsAuth.layer.pipe(Layer.provide(Layer.succeed(Auth, auth)))

  return { revoked, layer }
}

const revokeAll = AccountSessions.use(accountSessions => accountSessions.revokeAll(userId))

describe('AuthAccountSessionsService', () => {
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

      expect(error.service).toBe('AccountSessions')
      expect(revoked).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
