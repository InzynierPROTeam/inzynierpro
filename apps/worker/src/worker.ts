import { backgroundJobs, workerEnv, workerLayer } from '@inzpro/backend/worker'
import { Effect, Layer } from 'effect'

import { telemetry } from './layers.js'

export const jobs = Layer.unwrap(
  Effect.map(workerEnv, config =>
    backgroundJobs(config).pipe(Layer.provideMerge(telemetry(config))),
  ),
)

export const layer = Layer.unwrap(
  Effect.map(workerEnv, config =>
    workerLayer(config).pipe(Layer.provideMerge(telemetry(config))),
  ),
)
