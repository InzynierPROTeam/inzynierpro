import { Duration, Effect, Layer } from 'effect'
import { PersistedQueue } from 'effect/persistence'

import { BacklogWatch } from './BacklogWatch.js'
import { writeHeartbeats } from './Heartbeat.js'
import { type Supervise, Supervision } from './Supervision.js'

const failedJobRetention = Duration.days(365)

// EXTERNAL: Effect cleanup retains completed jobs for 30 days by default and failed ones forever unless told otherwise; their IDs remain deduplicated while they are stored.
const cleanup = PersistedQueue.layerCleanup({ failedTimeToLive: failedJobRetention })

export type WorkerOptions = {
  readonly heartbeatFile: string
  readonly release: string
}

export const layer = <A, E, R>(
  startConsumers: (supervise: Supervise) => Effect.Effect<A, E, R>,
  { heartbeatFile, release }: WorkerOptions,
) =>
  Layer.effectDiscard(
    Effect.gen(function* () {
      const supervision = yield* Supervision
      const backlogWatch = yield* BacklogWatch

      yield* supervision.supervise('watchBacklog', backlogWatch.watch)
      yield* startConsumers(supervision.supervise)

      const isHealthy = Effect.zipWith(
        supervision.isHealthy,
        backlogWatch.isHealthy,
        (consuming, workedOff) => consuming && workedOff,
      )

      yield* backlogWatch.firstRead.pipe(
        Effect.andThen(writeHeartbeats(heartbeatFile, release, isHealthy)),
        Effect.forkScoped,
      )

      yield* Effect.logInfo('Worker started')
      yield* Effect.addFinalizer(() => Effect.logInfo('Worker stopped'))
    }),
  ).pipe(Layer.provide([Supervision.layer, BacklogWatch.layer]), Layer.provideMerge(cleanup))
