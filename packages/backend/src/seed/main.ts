import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import { seedAccounts } from '~api/seed/accounts.js'
import { readSeedArguments } from '~api/seed/arguments.js'
import { seedTechnicalCatalogue } from '~api/seed/technical-catalogue.js'

Effect.gen(function* () {
  const accounts = yield* readSeedArguments(process.argv.slice(2))

  yield* seedTechnicalCatalogue
  yield* seedAccounts(accounts)
}).pipe(
  Effect.provide(
    Layer.mergeAll(Transaction.layer, LearningContent.storage).pipe(
      Layer.provideMerge(databaseLayerFromConfig),
    ),
  ),
  Effect.scoped,
  NodeRuntime.runMain,
)
