import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { databaseLayerFromConfig, migrate } from '@inzpro/backend/database'
import { Effect, Layer } from 'effect'

migrate.pipe(
  Effect.provide(Layer.mergeAll(databaseLayerFromConfig, NodeServices.layer)),
  Effect.scoped,
  NodeRuntime.runMain,
)
