import { describe, expect, it } from '@effect/vitest'
import { httpStatus } from '@inzpro/api-contracts/utils/http-status'
import { layer as redisLayer } from '@inzpro/redis'
import {
  layer as rateLimiterLayer,
  RateLimiter,
  RateLimiterStoreError,
} from '@inzpro/redis/rate-limiter'
import { Cause, Config, Effect, Exit, Layer, Schedule } from 'effect'
import { Digest, SecureRandom } from 'effect/crypto'
import { HttpClient, HttpServerRequest } from 'effect/http'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { integration } from '~backend/testing/SharedApi.js'

import {
  accountReadPolicy,
  accountWritePolicy,
  consumeRateLimit,
  type RateLimitPolicy,
} from './RateLimit.js'

const request = HttpServerRequest.fromWeb(new Request('http://localhost/'))

const unavailableStore = Layer.succeed(RateLimiter, {
  consume: () => Effect.fail(new RateLimiterStoreError({ cause: new Error('connection lost') })),
})

const redisStore = Layer.unwrap(
  Effect.map(Config.Redacted('REDIS_URL'), url => redisLayer({ url })),
)

const limiter = rateLimiterLayer.pipe(Layer.provide(redisStore))

const burstPolicy: RateLimitPolicy = {
  ...accountWritePolicy,
  name: 'burst',
  limit: 10,
  window: '3 seconds',
}

const check = (policy: typeof accountReadPolicy) =>
  consumeRateLimit(policy, 'user', 'user-1').pipe(
    Effect.provide([unavailableStore, Digest.layerWebCrypto]),
    Effect.provideService(HttpServerRequest.HttpServerRequest, request),
    Effect.exit,
  )

describe('rate limiting', () => {
  it.effect('allows a read while the store is unavailable', () =>
    Effect.gen(function* () {
      expect(Exit.isSuccess(yield* check(accountReadPolicy))).toBe(true)
    }),
  )

  it.effect('fails a write as an infrastructure failure while the store is unavailable', () =>
    Effect.gen(function* () {
      const exit = yield* check(accountWritePolicy)
      const defects = Exit.isFailure(exit) ? exit.cause.reasons.filter(Cause.isDieReason) : []

      expect(defects.map(({ defect }) => defect)).toStrictEqual([expect.any(InfrastructureError)])
    }),
  )

  it.live('starts with a full bucket and refills it during the window', () =>
    Effect.gen(function* () {
      const secureRandom = yield* SecureRandom.SecureRandom
      const consume = consumeRateLimit(burstPolicy, 'user', yield* secureRandom.uuidV7())

      const allowed = consume.pipe(
        Effect.as(true),
        Effect.catchTag('RateLimitExceeded', () => Effect.succeed(false)),
      )

      const refilled = consume.pipe(Effect.retry(Schedule.spaced('10 millis')))
      const burst = Array.from({ length: burstPolicy.limit })

      expect(yield* Effect.forEach(burst, () => allowed)).not.toContain(false)
      expect(yield* allowed).toBe(false)

      yield* Effect.forEach(burst, () => refilled, { discard: true })
    }).pipe(
      Effect.provide([limiter, Digest.layerWebCrypto, SecureRandom.layerWebCrypto]),
      Effect.provideService(HttpServerRequest.HttpServerRequest, request),
    ),
  )
})

integration('a rate-limited endpoint', it => {
  it.effect('counts a request that does not decode', () =>
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient

      const response = yield* httpClient.get(
        '/api/v1/qualification-paths/specializations?limit=none',
      )

      expect(response.status).toBe(httpStatus.badRequest)
      expect(response.headers['x-ratelimit-remaining']).toBeDefined()
    }),
  )
})
