import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { AccountDeletion } from '~backend/modules/identity/public.js'

import { AccountCleanupScheduler } from '../application/ports/AccountCleanupScheduler.js'
import * as AccountCleanupRecoveryHandler from './AccountCleanupRecoveryHandler.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000009')

describe('AccountCleanupRecoveryHandler', () => {
  it.effect('offers the pending cleanups again, also when delivered twice', () => {
    const scheduled: Array<UserId> = []

    const layer = Layer.mergeAll(
      Layer.mock(AccountDeletion)({ findPending: () => Effect.succeed([userId]) }),
      Layer.mock(AccountCleanupScheduler)({
        scheduleAgain: accountId => Effect.sync(() => void scheduled.push(accountId)),
      }),
    )

    return Effect.gen(function* () {
      yield* AccountCleanupRecoveryHandler.handle()
      yield* AccountCleanupRecoveryHandler.handle()

      expect(scheduled).toEqual([userId, userId])
    }).pipe(Effect.provide(layer))
  })
})
