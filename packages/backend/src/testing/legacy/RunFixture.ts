import { Effect, Layer } from 'effect'
import { commands } from '~backend/layers.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'

const fixturesLayer = Layer.merge(commands, LearningContent.storage).pipe(
  Layer.provide(testDatabaseLayer),
)

export const runFixture = <A, E>(
  operation: Effect.Effect<A, E, Layer.Success<typeof fixturesLayer>>,
) => Effect.runPromise(operation.pipe(Effect.provide(fixturesLayer), Effect.scoped))
