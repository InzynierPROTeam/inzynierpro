import { Redis } from '@inzpro/redis'
import { Context, Duration, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export const heartbeatLifetime = Duration.minutes(1)

const releaseKey = (release: string) => `worker-release:${release}`

export class WorkerReleases extends Context.Service<
  WorkerReleases,
  {
    readonly report: (release: string) => Effect.Effect<void, InfrastructureError>
    readonly isReported: (release: string) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/runtime/worker/WorkerReleases') {
  static readonly layer = Layer.effect(
    WorkerReleases,
    Effect.gen(function* () {
      const redis = yield* Redis

      return WorkerReleases.of({
        report: Effect.fn('Worker.WorkerReleases.report')(function* (release) {
          yield* Effect.tryPromise(() =>
            redis.set(releaseKey(release), release, {
              expiration: { type: 'PX', value: Duration.toMillis(heartbeatLifetime) },
            }),
          )
        }, InfrastructureError.wrap('WorkerReleases')),

        isReported: Effect.fn('Worker.WorkerReleases.isReported')(function* (release) {
          return (yield* Effect.tryPromise(() => redis.exists(releaseKey(release)))) > 0
        }, InfrastructureError.wrap('WorkerReleases')),
      })
    }),
  )
}
