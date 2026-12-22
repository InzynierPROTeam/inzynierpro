import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Clock, Config, Effect } from 'effect'
import { HttpApiClient } from 'effect/http-api'

import { integration } from './SharedApi.js'
import { TestDatabase } from './TestDatabase.js'
import { testDatabaseStatements } from './TestDatabaseStatements.js'

integration('the shared API of a test worker', it => {
  it.effect('serves the seeded catalogue from the database of the worker', () =>
    Effect.gen(function* () {
      const testDatabase = yield* TestDatabase
      const statements = yield* testDatabaseStatements
      const client = yield* HttpApiClient.make(Api)

      const connected = yield* statements.findCurrent()
      const specializations = yield* client.QualificationPaths.ListSpecializations({ query: {} })

      expect(connected.name).toBe(testDatabase.name)
      expect(testDatabase.name).toBe(`inzpro_test_${yield* Config.String('VITEST_POOL_ID')}`)
      expect(specializations.data.length).toBeGreaterThan(0)
    }),
  )

  it.effect('runs on the live clock', () =>
    Effect.gen(function* () {
      expect(yield* Clock.currentTimeMillis).toBeGreaterThan(0)
    }),
  )
})

integration('a later block of the same file', it => {
  it.effect('reuses the layer the worker has built', () =>
    Effect.gen(function* () {
      const testDatabase = yield* TestDatabase

      expect(testDatabase.copiesInWorker).toBe(1)
    }),
  )
})
