import { NodeRuntime } from '@effect/platform-node'
import { jobStatusReport } from '@inzpro/backend/worker'
import { Effect, Layer } from 'effect'

import * as EnvProvider from './env.js'
import * as Worker from './worker.js'

jobStatusReport.pipe(
  Effect.provide(Worker.jobs.pipe(Layer.provide(EnvProvider.layer))),
  NodeRuntime.runMain,
)
