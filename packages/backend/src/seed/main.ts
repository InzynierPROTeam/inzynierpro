import { NodeRuntime } from '@effect/platform-node'
import { Effect, Layer } from 'effect'
import { databaseLayerFromConfig } from '~backend/database/DatabaseLayer.js'
import { Transaction } from '~backend/database/Transaction.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import { seedAccounts } from '~backend/seed/Accounts.js'
import { readSeedArguments } from '~backend/seed/Arguments.js'
import { seedTechnicalCatalogue } from '~backend/seed/TechnicalCatalogue.js'

const seedConnections = 5

Effect.gen(function* () {
  const accounts = yield* readSeedArguments(process.argv.slice(2))

  yield* seedTechnicalCatalogue
  yield* seedAccounts(accounts)
}).pipe(
  Effect.provide(
    Layer.mergeAll(Transaction.layer, LearningContent.storage).pipe(
      Layer.provideMerge(databaseLayerFromConfig(seedConnections)),
    ),
  ),
  Effect.scoped,
  NodeRuntime.runMain,
)
