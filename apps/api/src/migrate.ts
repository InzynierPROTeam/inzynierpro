import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig, migrate } from '@inzpro/backend/database'
import { Effect } from 'effect'

import { oneOffProcess } from './layers.js'

const migrationConnections = 1

migrate.pipe(
  Effect.provide(databaseLayerFromConfig(migrationConnections)),
  Effect.scoped,
  oneOffProcess,
  NodeRuntime.runMain({ disableErrorReporting: true }),
)
