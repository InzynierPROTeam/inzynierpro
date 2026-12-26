import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig, periodXpRebuild } from '@inzpro/backend/database'
import { Effect } from 'effect'

import { oneOffTelemetry } from './layers.js'

const rebuildConnections = 1

periodXpRebuild.pipe(
  Effect.provide(databaseLayerFromConfig(rebuildConnections)),
  Effect.scoped,
  Effect.provide(oneOffTelemetry),
  NodeRuntime.runMain,
)
