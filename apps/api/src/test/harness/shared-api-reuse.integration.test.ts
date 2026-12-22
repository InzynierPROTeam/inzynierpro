import { expect } from '@effect/vitest'
import { Effect } from 'effect'

import { integration } from './shared-api.js'
import { TestDatabase } from './test-database.js'

integration('another test file', it => {
  it.effect('reuses the layer the worker has built', () =>
    Effect.gen(function* () {
      const database = yield* TestDatabase

      expect(database.copiesInWorker).toBe(1)
    }),
  )
})
