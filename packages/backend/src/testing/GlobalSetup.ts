import { NodeServices } from '@effect/platform-node'
import { databaseLayer } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { processEnv } from '~backend/runtime/config/Environment.js'
import { migrate } from '~backend/runtime/database/Migrator.js'

import { templateNameOf, withDatabaseName } from './DatabaseUrl.js'
import { seedCatalogue } from './SeededCatalogue.js'
import { recreateDatabase } from './TestDatabase.js'

const emptyDatabase = 'template1'

const prepareTemplate = Effect.gen(function* () {
  const { DATABASE_URL: server } = yield* processEnv
  const template = templateNameOf(server)

  yield* recreateDatabase(server, template, emptyDatabase)
  yield* Effect.andThen(migrate, seedCatalogue).pipe(
    Effect.provide(
      Layer.mergeAll(
        databaseLayer({ url: withDatabaseName(server, template), maxConnections: 1 }),
        NodeServices.layer,
      ),
    ),
    Effect.scoped,
  )
})

export default async function setup() {
  await Effect.runPromise(prepareTemplate)
}
