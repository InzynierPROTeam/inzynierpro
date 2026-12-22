import { databaseLayer } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import * as Identity from '~backend/modules/identity/layers.js'
import { TestDatabase } from '~backend/testing/TestDatabase.js'

import * as Notifications from '../layers.js'

const fixtureConnections = 3

export const onTestDatabase = Layer.unwrap(
  Effect.gen(function* () {
    const testDatabase = yield* TestDatabase

    return Notifications.services.pipe(
      Layer.provide(Identity.services),
      Layer.provideMerge(Layer.mergeAll(Notifications.adapters, Identity.adapters)),
      Layer.provideMerge(Transaction.layer),
      Layer.provide(databaseLayer({ url: testDatabase.url, maxConnections: fixtureConnections })),
    )
  }),
)
