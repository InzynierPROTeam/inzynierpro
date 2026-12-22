import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig, migrate } from '@inzpro/backend/database'
import { Effect, Layer } from 'effect'

import * as EnvProvider from './env.js'

const migrationConnections = 1

migrate.pipe(
  Effect.provide(
    databaseLayerFromConfig(migrationConnections).pipe(Layer.provide(EnvProvider.layer)),
  ),
  Effect.scoped,
  NodeRuntime.runMain,
)
