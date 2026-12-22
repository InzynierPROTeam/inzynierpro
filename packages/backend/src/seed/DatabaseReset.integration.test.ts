import { expect } from '@effect/vitest'
import { databaseLayer } from '@inzpro/db'
import { ConfigProvider, Effect, Exit, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { processEnv } from '~backend/runtime/config/Environment.js'
import { resetDatabase } from '~backend/seed/DatabaseReset.js'
import { templateNameOf, withDatabaseName } from '~backend/testing/DatabaseUrl.js'
import { integration } from '~backend/testing/SharedApi.js'
import { recreateDatabase } from '~backend/testing/TestDatabase.js'

const countRows = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return yield* SqlSchema.findOne({
    Request: Schema.Void,
    Result: Schema.Struct({ chambers: Schema.Int, migrations: Schema.Int, queue: Schema.Int }),
    execute: () => sql`
      SELECT (SELECT count(*)::int FROM general_chambers) AS chambers,
        (SELECT count(*)::int FROM effect_sql_migrations) AS migrations,
        (SELECT count(*)::int FROM background_jobs_migrations) AS queue
    `,
  })(undefined)
})

const resetIn = (environment: string) =>
  resetDatabase.pipe(
    Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ NODE_ENV: environment }))),
  )

const throwawayDatabase = Effect.gen(function* () {
  const { DATABASE_URL: server } = yield* processEnv
  const name = `${templateNameOf(server)}_reset`

  yield* recreateDatabase(server, name, templateNameOf(server))

  return databaseLayer({ url: withDatabaseName(server, name), maxConnections: 1 })
})

integration('database reset', it => {
  it.effect('refuses to run outside development and keeps the data', () =>
    Effect.gen(function* () {
      const database = yield* throwawayDatabase

      yield* Effect.gen(function* () {
        const before = yield* countRows

        const exits = yield* Effect.forEach(['test', 'production'], environment =>
          Effect.exit(resetIn(environment)),
        )

        expect(exits.map(Exit.isFailure)).toEqual([true, true])
        expect(yield* countRows).toEqual(before)
      }).pipe(Effect.provide(database))
    }),
  )

  it.effect('leaves an empty, fully migrated database in development', () =>
    Effect.gen(function* () {
      const database = yield* throwawayDatabase

      yield* Effect.gen(function* () {
        const before = yield* countRows

        yield* resetIn('development')

        expect(before.chambers).toBeGreaterThan(0)
        expect(yield* countRows).toEqual({ ...before, chambers: 0 })
      }).pipe(Effect.provide(database))
    }),
  )
})
