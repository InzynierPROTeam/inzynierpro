import { NodeServices } from '@effect/platform-node'
import { databaseLayer } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { processEnv } from '~api/lib/env.js'
import { migrate } from '~api/lib/migrator.js'

import { templateNameOf, withDatabaseName } from './database-url.js'
import { seedCatalogue } from './seeded-catalogue.js'
import { recreateDatabase } from './test-database.js'

const emptyDatabase = 'template1'

const prepareTemplate = Effect.gen(function* () {
  const { DATABASE_URL: server } = yield* processEnv
  const template = templateNameOf(server)

  yield* recreateDatabase(server, template, emptyDatabase)
  yield* Effect.andThen(migrate, seedCatalogue).pipe(
    Effect.provide(
      Layer.mergeAll(
        databaseLayer({ url: withDatabaseName(server, template) }),
        NodeServices.layer,
      ),
    ),
    Effect.scoped,
  )
})

export default async function setup() {
  await Effect.runPromise(prepareTemplate)
}
