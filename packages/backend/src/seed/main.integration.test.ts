import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { NodeServices } from '@effect/platform-node'
import { expect } from '@effect/vitest'
import { databaseLayer } from '@inzpro/db'
import { Effect, Layer, Redacted, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { migrate } from '~backend/database/Migrator.js'
import { processEnv } from '~backend/runtime/config/Environment.js'
import { templateNameOf, withDatabaseName } from '~backend/testing/DatabaseUrl.js'
import { integration } from '~backend/testing/SharedApi.js'
import { recreateDatabase } from '~backend/testing/TestDatabase.js'

const emptyDatabase = 'template1'
const seedRunsTimeout = 120_000

const workspace = fileURLToPath(new URL('../..', import.meta.url))

const countRows = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return yield* SqlSchema.findAll({
    Request: Schema.Void,
    Result: Schema.Struct({ name: Schema.String, rows: Schema.Int }),
    execute: () => sql`
      SELECT tablename AS name,
        (xpath('/row/count/text()', query_to_xml(format('SELECT count(*) FROM %I', tablename), false, true, '')))[1]::text::int AS rows
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `,
  })(undefined)
})

const seed = (url: Redacted.Redacted, args: ReadonlyArray<string>) =>
  Effect.tryPromise(() =>
    promisify(execFile)(process.execPath, ['--import', 'tsx', 'src/seed/main.ts', ...args], {
      cwd: workspace,
      env: { ...process.env, DATABASE_URL: Redacted.value(url) },
    }),
  )

integration('seed command', it => {
  it.effect(
    '--demo --admin fills an empty database and adds nothing when run again',
    () =>
      Effect.gen(function* () {
        const { DATABASE_URL: server } = yield* processEnv
        const name = `${templateNameOf(server)}_seed`

        yield* recreateDatabase(server, name, emptyDatabase)
        const url = withDatabaseName(server, name)

        const database = Layer.mergeAll(
          databaseLayer({ url, maxConnections: 1 }),
          NodeServices.layer,
        )

        yield* Effect.gen(function* () {
          yield* migrate

          const args = ['--demo', 'demo@example.com', '--admin', 'admin@example.com']

          yield* seed(url, args)
          const first = yield* countRows

          yield* seed(url, args)

          expect(first.find(table => table.name === 'users')!.rows).toBeGreaterThan(1)
          expect(yield* countRows).toEqual(first)
        }).pipe(Effect.provide(database))
      }),
    seedRunsTimeout,
  )
})
