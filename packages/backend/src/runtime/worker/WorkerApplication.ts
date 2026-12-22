import { Effect, Layer } from 'effect'
import { PersistedQueue } from 'effect/persistence'

// EXTERNAL: Effect cleanup retains completed jobs for 30 days by default; their IDs remain deduplicated during that period. Failed jobs remain stored.
// TODO: Decide how long failed jobs are kept; their stored failures can hold more than IDs.
const cleanup = PersistedQueue.layerCleanup()

export const layer = <Failure, Required>(consumers: Effect.Effect<void, Failure, Required>) =>
  Layer.effectDiscard(
    Effect.gen(function* () {
      yield* consumers

      yield* Effect.logInfo('Worker started')
      yield* Effect.addFinalizer(() => Effect.logInfo('Worker stopped'))
    }),
  ).pipe(Layer.provideMerge(cleanup))
