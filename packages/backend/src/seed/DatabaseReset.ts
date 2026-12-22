import { Config, Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { migrate } from '~backend/database/Migrator.js'

export const resetDatabase = Effect.gen(function* () {
  yield* Config.Literal('development', 'NODE_ENV')
  const sql = yield* SqlClient.SqlClient

  yield* sql`DROP SCHEMA public CASCADE`
  yield* sql`CREATE SCHEMA public`
  yield* migrate
})
