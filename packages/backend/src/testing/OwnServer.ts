import { databaseLayer } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { type Env, processEnv } from '~backend/runtime/config/Environment.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { templateNameOf, withDatabaseName } from './DatabaseUrl.js'
import * as TestApi from './TestApi.js'
import { recreateDatabase, TestDatabase } from './TestDatabase.js'

const connections = 3

const ownDatabase = Effect.fnUntraced(function* (purpose: string) {
  const { DATABASE_URL: server } = yield* processEnv
  const testDatabase = yield* TestDatabase
  const name = `${testDatabase.name}_${purpose}`

  yield* recreateDatabase(server, name, templateNameOf(server))

  return withDatabaseName(server, name)
})

export const onOwnServer = <A, E, R>(
  purpose: string,
  moduleLayer: Layer.Layer<A, E, R>,
  overrides: Partial<Env> = {},
) =>
  Layer.fresh(
    Layer.unwrap(
      Effect.gen(function* () {
        const url = yield* ownDatabase(purpose)

        return moduleLayer.pipe(
          Layer.provideMerge(Transaction.layer),
          Layer.provideMerge(databaseLayer({ url, maxConnections: connections })),
          Layer.provideMerge(TestApi.configured({ ...overrides, DATABASE_URL: url })),
        )
      }),
    ),
  )
