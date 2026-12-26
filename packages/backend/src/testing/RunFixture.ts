import { Effect, Layer } from 'effect'
import { commands } from '~backend/layers.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'

const fixturesLayer = Layer.merge(commands, S3FileStorage.layer).pipe(
  Layer.provideMerge(testDatabaseLayer),
)

export const runFixture = <A, E>(
  operation: Effect.Effect<A, E, Layer.Success<typeof fixturesLayer>>,
) => Effect.runPromise(operation.pipe(Effect.provide(fixturesLayer), Effect.scoped))
