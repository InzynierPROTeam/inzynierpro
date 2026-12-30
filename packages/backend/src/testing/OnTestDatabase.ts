import { databaseLayer } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import * as Search from '~backend/modules/search/layers.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { TestDatabase } from './TestDatabase.js'

const connections = 4

export const onTestDatabase = <A, E, R>(moduleLayer: Layer.Layer<A, E, R>) =>
  Layer.fresh(
    Layer.unwrap(
      Effect.gen(function* () {
        const testDatabase = yield* TestDatabase

        return moduleLayer.pipe(
          Layer.provideMerge(Transaction.layer),
          Layer.provideMerge(Search.adapters),
          Layer.provideMerge(databaseLayer({ url: testDatabase.url, maxConnections: connections })),
        )
      }),
    ),
  )
