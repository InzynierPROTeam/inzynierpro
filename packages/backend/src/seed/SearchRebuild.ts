import { NodeRuntime } from '@effect/platform-node'
import { Effect, Layer } from 'effect'
import * as Search from '~backend/modules/search/layers.js'
import { SearchIndex } from '~backend/modules/search/public.js'
import { databaseLayerFromConfig } from '~backend/runtime/database/DatabaseLayer.js'

SearchIndex.use(index => index.rebuild).pipe(
  Effect.provide(Search.adapters.pipe(Layer.provide(databaseLayerFromConfig(1)))),
  NodeRuntime.runMain,
)
