import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Clock, Config, DateTime, Effect, Redacted } from 'effect'
import { HttpApiClient } from 'effect/http-api'

import { catalogueTestTime } from './Clock.js'
import { integration } from './SharedApi.js'
import { TestBucket } from './TestBucket.js'
import { TestDatabase } from './TestDatabase.js'
import { testDatabaseStatements } from './TestDatabaseStatements.js'
import { TestRedis } from './TestRedis.js'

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

  it.effect('keeps its keys and objects apart from other workers', () =>
    Effect.gen(function* () {
      const poolId = yield* Config.String('VITEST_POOL_ID')
      const testRedis = yield* TestRedis
      const testBucket = yield* TestBucket

      expect(new URL(Redacted.value(testRedis.url)).pathname).toBe(`/${poolId}`)
      expect(testBucket.config.bucket.endsWith(`-${poolId}`)).toBe(true)
    }),
  )

  it.effect('starts on the fixed business time of the catalogue', () =>
    Effect.gen(function* () {
      expect(yield* Clock.currentTimeMillis).toBe(DateTime.toEpochMillis(catalogueTestTime))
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
