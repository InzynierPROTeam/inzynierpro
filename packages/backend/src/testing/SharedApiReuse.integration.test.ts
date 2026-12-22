import { expect } from '@effect/vitest'
import { Effect } from 'effect'

import { integration } from './SharedApi.js'
import { TestDatabase } from './TestDatabase.js'

integration('another test file', it => {
  it.effect('reuses the layer the worker has built', () =>
    Effect.gen(function* () {
      const testDatabase = yield* TestDatabase

      expect(testDatabase.copiesInWorker).toBe(1)
    }),
  )
})
