import { Config, Effect, Redacted, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { migrate } from '~backend/runtime/database/Migrator.js'

const localHosts: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]'])

const hostOverrides = ['host', 'hostaddr']

export class UnsafeDatabaseReset extends Schema.TaggedError<
  UnsafeDatabaseReset,
  { readonly brand: unique symbol }
>()('UnsafeDatabaseReset', { message: Schema.String }) {}

const requireLocalDatabase = Effect.gen(function* () {
  const url = new URL(Redacted.value(yield* Config.Redacted('DATABASE_URL')))
  const target = { 'server.address': url.hostname, 'db.namespace': url.pathname.slice(1) }

  if (!localHosts.has(url.hostname) || hostOverrides.some(name => url.searchParams.has(name))) {
    return yield* new UnsafeDatabaseReset({
      message: `db:reset drops only a database on this machine; DATABASE_URL points at "${url.hostname}" or overrides its host.`,
    })
  }

  return target
})

export const resetDatabase = Effect.gen(function* () {
  yield* Config.Literal('development', 'NODE_ENV')
  const target = yield* requireLocalDatabase
  const sql = yield* SqlClient.SqlClient

  yield* Effect.logInfo('Resetting the database').pipe(Effect.annotateLogs(target))
  yield* sql`DROP SCHEMA public CASCADE`
  yield* sql`CREATE SCHEMA public`
  yield* migrate
})
