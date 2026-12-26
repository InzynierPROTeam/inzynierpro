import { NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig, periodXpRebuild } from '@inzpro/backend/database'
import { Effect } from 'effect'

const rebuildConnections = 1

periodXpRebuild.pipe(
  Effect.provide(databaseLayerFromConfig(rebuildConnections)),
  Effect.scoped,
  NodeRuntime.runMain,
)
