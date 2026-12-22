import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import { seedAccounts } from '~backend/seed/Accounts.js'
import { readSeedArguments } from '~backend/seed/Arguments.js'
import { seedTechnicalCatalogue } from '~backend/seed/TechnicalCatalogue.js'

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
