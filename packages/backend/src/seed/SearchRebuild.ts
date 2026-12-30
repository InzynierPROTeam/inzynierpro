import { NodeRuntime } from '@effect/platform-node'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { databaseLayerFromConfig } from '~backend/runtime/database/DatabaseLayer.js'

Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`SELECT refresh_search(NULL,NULL)`
}).pipe(Effect.provide(databaseLayerFromConfig(1)), NodeRuntime.runMain)
