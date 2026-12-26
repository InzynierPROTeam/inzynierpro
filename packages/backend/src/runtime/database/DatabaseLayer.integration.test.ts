import { expect } from '@effect/vitest'
import { ConfigProvider, Effect, Layer, Redacted } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'
import { TestDatabase } from '~backend/testing/TestDatabase.js'
import { testDatabaseStatements } from '~backend/testing/TestDatabaseStatements.js'

import { databaseLayerFromConfig } from './DatabaseLayer.js'

const connectedTo = (variables: Record<string, string>) =>
  Effect.gen(function* () {
    const statements = yield* testDatabaseStatements

    return yield* statements.findCurrent()
  }).pipe(
    Effect.provide(
      Layer.fresh(databaseLayerFromConfig(1)).pipe(
        Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(variables))),
      ),
    ),
    Effect.scoped,
  )

integration('databaseLayerFromConfig', it => {
  it.effect('connects to the database the configuration names', () =>
    Effect.gen(function* () {
      const { name, url } = yield* TestDatabase

      expect(yield* connectedTo({ DATABASE_URL: Redacted.value(url) })).toEqual({ name })
    }),
  )

  it.effect('refuses to start without a database address', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(connectedTo({}))

      expect(failure.message).toContain('DATABASE_URL')
    }),
  )
})
