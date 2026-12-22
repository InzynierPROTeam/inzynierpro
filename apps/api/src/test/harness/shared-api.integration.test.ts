import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Config, Duration, Effect } from 'effect'
import { HttpApiClient } from 'effect/http-api'

import { integration } from './shared-api.js'
import { TestDatabase } from './test-database.js'
import { testDatabaseStatements } from './test-database.statements.postgres.js'

integration('the shared API of a test worker', it => {
  it.effect('serves the seeded catalogue from the database of the worker', () =>
    Effect.gen(function* () {
      const database = yield* TestDatabase
      const statements = yield* testDatabaseStatements
      const client = yield* HttpApiClient.make(Api)

      const connected = yield* statements.findCurrent()
      const specializations = yield* client.QualificationPaths.ListSpecializations({ query: {} })

      expect(connected.name).toBe(database.name)
      expect(database.name).toBe(`inzpro_test_${yield* Config.String('VITEST_POOL_ID')}`)
      expect(specializations.data.length).toBeGreaterThan(0)
    }),
  )

  it.effect('runs on the live clock', () => Effect.sleep(Duration.millis(5)))
})

integration('a later block of the same file', it => {
  it.effect('reuses the layer the worker has built', () =>
    Effect.gen(function* () {
      const database = yield* TestDatabase

      expect(database.copiesInWorker).toBe(1)
    }),
  )
})
