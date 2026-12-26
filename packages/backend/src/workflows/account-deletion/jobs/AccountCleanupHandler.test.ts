import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'

import { cleanupStubs } from '../testing/CleanupStubs.js'
import * as AccountCleanupHandler from './AccountCleanupHandler.js'

const delivery = AccountCleanupHandler.handle({
  userId: UserId.make('0190a000-0000-7000-8000-000000000009'),
})

describe('AccountCleanupHandler', () => {
  it.effect('cleans up the account once and skips the same job delivered again', () => {
    const { journal, layer } = cleanupStubs()

    return Effect.gen(function* () {
      expect(yield* delivery).toBeUndefined()
      expect(yield* delivery).toBe(jobSkipped)
      expect(journal.entries.filter(entry => entry === 'delete user')).toHaveLength(1)
    }).pipe(Effect.provide(layer))
  })
})
