import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig, migrate } from '@inzpro/backend/database'
import { Effect } from 'effect'

const migrationConnections = 1

migrate.pipe(
  Effect.provide(databaseLayerFromConfig(migrationConnections)),
  Effect.scoped,
  NodeRuntime.runMain,
)
