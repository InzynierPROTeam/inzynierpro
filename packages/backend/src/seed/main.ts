import { NodeRuntime } from '@effect/platform-node'
import { Effect, Layer } from 'effect'
import { databaseLayerFromConfig } from '~backend/runtime/database/DatabaseLayer.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { asOneOffProcess } from '~backend/runtime/observability/Observability.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { seedAccounts } from '~backend/seed/Accounts.js'
import { readSeedArguments } from '~backend/seed/Arguments.js'
import { resetDatabase } from '~backend/seed/DatabaseReset.js'
import { seedTechnicalCatalogue } from '~backend/seed/TechnicalCatalogue.js'

const seedConnections = 5

Effect.gen(function* () {
  const { reset, ...accounts } = yield* readSeedArguments(process.argv.slice(2))

  if (reset === true) {
    yield* resetDatabase
  }

  yield* seedTechnicalCatalogue
  yield* seedAccounts(accounts)
}).pipe(
  Effect.provide(
    Layer.mergeAll(Transaction.layer, S3FileStorage.layer).pipe(
      Layer.provideMerge(databaseLayerFromConfig(seedConnections)),
    ),
  ),
  Effect.scoped,
  asOneOffProcess('inzpro-seed'),
  NodeRuntime.runMain({ disableErrorReporting: true }),
)
