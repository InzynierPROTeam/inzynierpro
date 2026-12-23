import { Effect, Layer } from 'effect'
import { PersistedQueue } from 'effect/persistence'

import { BacklogWatch } from './BacklogWatch.js'
import { writeHeartbeats } from './Heartbeat.js'
import { type Supervise, Supervision } from './Supervision.js'

// EXTERNAL: Effect cleanup retains completed jobs for 30 days by default; their IDs remain deduplicated during that period. Failed jobs remain stored.
// TODO: Decide how long failed jobs are kept; their stored failures can hold more than IDs.
const cleanup = PersistedQueue.layerCleanup()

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
