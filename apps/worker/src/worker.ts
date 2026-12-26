import { workerEnv, workerLayer } from '@inzpro/backend/worker'
import { Effect, Layer } from 'effect'

import { telemetry } from './layers.js'

export const layer = Layer.unwrap(
  Effect.map(workerEnv, config => workerLayer(config).pipe(Layer.provideMerge(telemetry(config)))),
)
