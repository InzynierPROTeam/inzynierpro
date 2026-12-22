import { databaseLayer } from '@inzpro/db'
import { Config, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { expect, test } from 'vitest'

const testDatabaseLayer = Layer.unwrap(
  Effect.map(Config.Redacted('DATABASE_URL'), url => databaseLayer({ url, maxConnections: 1 })),
)

test('test database layer connects to the dedicated PostgreSQL database', async () => {
  const rows = await Effect.runPromise(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient

      return yield* sql`SELECT current_database() AS database`
    }).pipe(Effect.provide(testDatabaseLayer), Effect.scoped),
  )

  expect(rows).toEqual([{ database: 'inzpro_test' }])
})
