import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { commands } from '~api/layers.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'

const fixturesLayer = Layer.merge(commands, LearningContent.storage).pipe(
  Layer.provide(databaseLayerFromConfig),
)

export const runFixture = <A, E>(
  operation: Effect.Effect<A, E, Layer.Success<typeof fixturesLayer>>,
) => Effect.runPromise(operation.pipe(Effect.provide(fixturesLayer), Effect.scoped))
