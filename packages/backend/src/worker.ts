import { databaseLayer } from '@inzpro/db'
import { Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'
import {
  eliBuild,
  eliBuildSources,
  jobConsumers,
  queueReadiness,
  workerApplication,
} from '~backend/layers.js'
import type { ProcessEnv } from '~backend/runtime/config/Environment.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import * as WorkerApplication from '~backend/runtime/worker/WorkerApplication.js'

export { jobStatusReport } from '~backend/layers.js'

export { processEnv as workerEnv, type ProcessEnv } from '~backend/runtime/config/Environment.js'

const databaseConnections = 20

export const backgroundJobs = (config: ProcessEnv) =>
  workerApplication.pipe(
    Layer.provideMerge(jobQueueStoreLayer()),
    Layer.provideMerge(
      databaseLayer({ url: config.DATABASE_URL, maxConnections: databaseConnections }),
    ),
  )

export const workerLayer = (config: ProcessEnv) =>
  WorkerApplication.layer(jobConsumers).pipe(
    Layer.provide(eliBuild),
    Layer.provide(eliBuildSources),
    Layer.provide(SecureRandom.layerWebCrypto),
    Layer.provideMerge(queueReadiness),
    Layer.provideMerge(backgroundJobs(config)),
  )
