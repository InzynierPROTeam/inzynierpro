import { databaseLayer } from '@inzpro/db'
import { Config, Context, Effect, Layer, type Redacted } from 'effect'
import { processEnv } from '~api/lib/env.js'

import { templateNameOf, withDatabaseName, workerDatabaseNameOf } from './database-url.js'
import { testDatabaseStatements } from './test-database.statements.postgres.js'

export const recreateDatabase = (server: Redacted.Redacted, name: string, template: string) =>
  Effect.gen(function* () {
    const statements = yield* testDatabaseStatements

    yield* statements.drop(name)
    yield* statements.create({ name, template })
  }).pipe(Effect.provide(databaseLayer({ url: server, maxConnections: 1 })), Effect.scoped)

let copiesMadeByThisWorker = 0

export class TestDatabase extends Context.Service<
  TestDatabase,
  {
    readonly name: string
    readonly url: Redacted.Redacted
    readonly copiesInWorker: number
  }
>()('api/test/harness/TestDatabase') {
  static readonly layer = Layer.effect(
    TestDatabase,
    Effect.gen(function* () {
      const { DATABASE_URL: server } = yield* processEnv
      const name = workerDatabaseNameOf(server, yield* Config.String('VITEST_POOL_ID'))

      yield* recreateDatabase(server, name, templateNameOf(server))
      copiesMadeByThisWorker += 1

      return TestDatabase.of({
        name,
        url: withDatabaseName(server, name),
        copiesInWorker: copiesMadeByThisWorker,
      })
    }),
  )
}
