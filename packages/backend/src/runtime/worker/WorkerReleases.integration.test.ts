import { describe, expect, it } from '@effect/vitest'
import { layer as redisLayer, layerConnectingInBackground, Redis } from '@inzpro/redis'
import { Config, Duration, Effect, Layer, Redacted } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { patientRedisCommands } from '~backend/testing/TestRedis.js'

import { heartbeatLifetime, WorkerReleases } from './WorkerReleases.js'

const redisConnection = Layer.unwrap(
  Effect.map(Config.Redacted('REDIS_URL'), url => redisLayer({ url })),
).pipe(Layer.provide(patientRedisCommands))

const releases = WorkerReleases.layer.pipe(Layer.provideMerge(redisConnection))

const unreachableRedis = WorkerReleases.layer.pipe(
  Layer.provide(layerConnectingInBackground({ url: Redacted.make('redis://127.0.0.1:1') })),
)

const newRelease = Effect.flatMap(SecureRandom.SecureRandom, random => random.uuidV7())

describe('worker releases', () => {
  it.live('tells which release a worker has reported, also while two releases overlap', () =>
    Effect.gen(function* () {
      const workerReleases = yield* WorkerReleases
      const previous = yield* newRelease
      const next = yield* newRelease

      expect(yield* workerReleases.isReported(next)).toBe(false)

      yield* workerReleases.report(next)
      yield* workerReleases.report(previous)

      expect(yield* workerReleases.isReported(next)).toBe(true)
      expect(yield* workerReleases.isReported(previous)).toBe(true)
      expect(yield* workerReleases.isReported(yield* newRelease)).toBe(false)
    }).pipe(Effect.provide([releases, SecureRandom.layerWebCrypto])),
  )

  it.live('forgets a report as soon as a heartbeat would be stale', () =>
    Effect.gen(function* () {
      const workerReleases = yield* WorkerReleases
      const redis = yield* Redis
      const release = yield* newRelease

      yield* workerReleases.report(release)

      const [key = ''] = yield* Effect.tryPromise(() => redis.keys(`*${release}`))
      const remaining = yield* Effect.tryPromise(() => redis.pTTL(key))

      expect(remaining).toBeGreaterThan(0)
      expect(remaining).toBeLessThanOrEqual(Duration.toMillis(heartbeatLifetime))
    }).pipe(Effect.provide([releases, SecureRandom.layerWebCrypto])),
  )

  it.live('fails as infrastructure while Redis is unreachable', () =>
    Effect.gen(function* () {
      const workerReleases = yield* WorkerReleases

      expect(yield* Effect.flip(workerReleases.report('release'))).toBeInstanceOf(
        InfrastructureError,
      )
      expect(yield* Effect.flip(workerReleases.isReported('release'))).toBeInstanceOf(
        InfrastructureError,
      )
    }).pipe(Effect.provide(unreachableRedis)),
  )
})
