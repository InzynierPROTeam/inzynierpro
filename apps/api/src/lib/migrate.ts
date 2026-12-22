import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { migrate } from '~api/lib/migrator.js'

migrate.pipe(
  Effect.provide(Layer.mergeAll(databaseLayerFromConfig, NodeServices.layer)),
  Effect.scoped,
  NodeRuntime.runMain,
)
