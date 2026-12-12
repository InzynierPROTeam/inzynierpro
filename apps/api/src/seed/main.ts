import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { fileStorageS3LayerFromConfig } from '~api/modules/learning-content/infrastructure/file-storage.service.s3.js'
import { seedAccounts } from '~api/seed/accounts.js'
import { readSeedArguments } from '~api/seed/arguments.js'
import { seedTechnicalCatalogue } from '~api/seed/technical-catalogue.js'

Effect.gen(function* () {
  const accounts = yield* readSeedArguments(process.argv.slice(2))

  yield* seedTechnicalCatalogue
  yield* seedAccounts(accounts)
}).pipe(
  Effect.provide(Layer.mergeAll(databaseLayerFromConfig, fileStorageS3LayerFromConfig)),
  Effect.scoped,
  NodeRuntime.runMain,
)
