import { expect, it } from '@effect/vitest'
import { databaseLayer } from '@inzpro/db'
import { Context, Effect, Layer } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { onTestDatabase } from './OnTestDatabase.js'
import { TestDatabase } from './TestDatabase.js'

it.effect('builds a module layer anew although another pool already built its parts', () =>
  Effect.gen(function* () {
    const testDatabase = yield* TestDatabase
    const memoMap = yield* Layer.makeMemoMap
    const scope = yield* Effect.scope
    const otherPool = databaseLayer({ url: testDatabase.url, maxConnections: 1 })

    const other = yield* Layer.buildWithMemoMap(
      Transaction.layer.pipe(Layer.provide(otherPool)),
      memoMap,
      scope,
    )

    const module = yield* Layer.buildWithMemoMap(onTestDatabase(Layer.empty), memoMap, scope)

    expect(Context.get(module, Transaction)).not.toBe(Context.get(other, Transaction))
  }).pipe(Effect.provide(TestDatabase.layer)),
)
