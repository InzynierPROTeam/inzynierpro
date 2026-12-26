import { NodeFileSystem } from '@effect/platform-node'
import { databaseLayer } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'
import {
  accountSessions,
  eliBuild,
  eliBuildSources,
  queueReadiness,
  startJobConsumers,
  workerApplication,
  workerRedis,
} from '~backend/layers.js'
import type { ProcessEnv, WorkerEnv } from '~backend/runtime/config/Environment.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import * as WorkerApplication from '~backend/runtime/worker/WorkerApplication.js'
import { WorkerReleases } from '~backend/runtime/worker/WorkerReleases.js'
import { reportWorkerStatus } from '~backend/runtime/worker/WorkerStatus.js'

export { type ProcessEnv, workerEnv, type WorkerEnv } from '~backend/runtime/config/Environment.js'

const statusConnections = 1

const database = (config: ProcessEnv, maxConnections: number) =>
  databaseLayer({ url: config.DATABASE_URL, maxConnections })

export const workerStatus = (config: WorkerEnv) =>
  reportWorkerStatus(config.WORKER_HEARTBEAT_FILE).pipe(
    Effect.provide(
      Layer.mergeAll(
        JobBacklogReader.layer.pipe(Layer.provide(database(config, statusConnections))),
        NodeFileSystem.layer,
      ),
    ),
  )

export const backgroundJobs = (config: ProcessEnv) =>
  workerApplication.pipe(
    Layer.provideMerge(jobQueueStoreLayer()),
    Layer.provideMerge(database(config, config.DATABASE_POOL_SIZE)),
  )

export const workerLayer = (config: WorkerEnv) =>
  WorkerApplication.layer(startJobConsumers, {
    heartbeatFile: config.WORKER_HEARTBEAT_FILE,
    release: config.RELEASE_SHA,
  }).pipe(
    Layer.provide(eliBuild),
    Layer.provide(eliBuildSources),
    Layer.provide([accountSessions(config), WorkerReleases.layer]),
    Layer.provide(workerRedis(config)),
    Layer.provide([SecureRandom.layerWebCrypto, NodeFileSystem.layer]),
    Layer.provideMerge(queueReadiness),
    Layer.provideMerge(backgroundJobs(config)),
  )
