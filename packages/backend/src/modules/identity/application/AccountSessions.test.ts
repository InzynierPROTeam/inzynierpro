import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccountSessions } from './AccountSessions.js'
import { LoginSessionRepository } from './ports/LoginSessionRepository.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')
const unavailable = new InfrastructureError({ service: 'Test', cause: 'unavailable' })

describe('AccountSessions', () => {
  it.effect('passes on a revocation that failed, so deletion does not go on', () =>
    Effect.gen(function* () {
      const accountSessions = yield* AccountSessions

      expect(yield* Effect.flip(accountSessions.revokeAll(userId))).toBe(unavailable)
    }).pipe(
      Effect.provide(
        AccountSessions.layer.pipe(
          Layer.provide(
            Layer.mock(LoginSessionRepository)({ revokeAll: () => Effect.fail(unavailable) }),
          ),
        ),
      ),
    ),
  )
})
