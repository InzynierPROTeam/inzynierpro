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
import { patientRedisCommands } from '~backend/testing/TestRedis.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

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
).pipe(Layer.provide(patientRedisCommands))

const limiter = rateLimiterLayer.pipe(Layer.provide(redisStore))

const limiting = Layer.mergeAll(
  limiter,
  Digest.layerWebCrypto,
  SecureRandom.layerWebCrypto,
  Layer.succeed(HttpServerRequest.HttpServerRequest, request),
)

const burstPolicy: RateLimitPolicy = {
  ...accountWritePolicy,
  name: 'burst',
  limit: 10,
  window: '1 day',
}

const refillPolicy: RateLimitPolicy = {
  ...accountWritePolicy,
  name: 'refill',
  limit: 2,
  window: '200 millis',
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

  it.live('starts with a full bucket that holds the limit', () =>
    Effect.gen(function* () {
      const secureRandom = yield* SecureRandom.SecureRandom
      const consume = consumeRateLimit(burstPolicy, 'user', yield* secureRandom.uuidV7())

      const allowed = consume.pipe(
        Effect.as(true),
        Effect.catchTag('RateLimitExceeded', () => Effect.succeed(false)),
      )

      const burst = Array.from({ length: burstPolicy.limit })

      expect(yield* Effect.forEach(burst, () => allowed)).not.toContain(false)
      expect(yield* allowed).toBe(false)
    }).pipe(Effect.provide(limiting)),
  )

  it.live('refills the bucket during the window', () =>
    Effect.gen(function* () {
      const secureRandom = yield* SecureRandom.SecureRandom
      const consume = consumeRateLimit(refillPolicy, 'user', yield* secureRandom.uuidV7())
      const onceAllowed = consume.pipe(Effect.retry(Schedule.spaced('10 millis')))
      const beyondTheBucket = Array.from({ length: refillPolicy.limit * 2 })

      const allowed = yield* Effect.forEach(beyondTheBucket, () =>
        onceAllowed.pipe(Effect.as(true)),
      )

      expect(allowed).toHaveLength(beyondTheBucket.length)
    }).pipe(Effect.provide(limiting)),
  )
})

integration('a rate-limited endpoint', it => {
  it.effect('limits a public read per client address and says when to retry', () =>
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient
      const secureRandom = yield* SecureRandom.SecureRandom
      const address = yield* secureRandom.uuidV7()

      const list = (client: string) =>
        httpClient.get('/api/v1/qualification-paths/specializations?limit=1', {
          headers: { 'x-forwarded-for': client },
        })

      const first = yield* list(address)

      expect(first.headers['x-ratelimit-limit']).toBe('120')
      expect(first.headers['x-ratelimit-remaining']).toBe('119')

      const limited = yield* list(address).pipe(
        Effect.repeat({
          until: response => response.status === httpStatus.tooManyRequests,
          times: 200,
        }),
      )

      expect(limited.status).toBe(httpStatus.tooManyRequests)
      expect(yield* limited.json).toMatchObject({ type: 'rate_limit_exceeded' })
      expect(limited.headers['x-ratelimit-remaining']).toBe('0')
      expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0)
      expect((yield* list(yield* secureRandom.uuidV7())).status).not.toBe(
        httpStatus.tooManyRequests,
      )
    }),
  )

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

  it.effect('counts an undecodable submission as an attempt and not against the daily quota', () =>
    Effect.gen(function* () {
      const visitor = yield* signedInVisitor

      const send = (body: Readonly<Record<string, string>>) =>
        Effect.promise(() =>
          visitor.jar.fetch(new URL('/api/v1/submissions/app-reports', visitor.baseUrl), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }),
        )

      const invalid = yield* send({})

      const valid = yield* send({
        submissionId: '0190a000-0000-7000-8000-000000000001',
        category: 'bug',
        text: 'The counter shows zero.',
        pageUrl: 'http://localhost:8001/',
        clientVersion: 'test',
      })

      expect(invalid.status).toBe(httpStatus.badRequest)
      expect(invalid.headers.get('x-ratelimit-limit')).toBe(String(accountWritePolicy.limit))
      expect(valid.ok).toBe(true)
      expect(valid.headers.get('x-ratelimit-limit')).toBe('10')
      expect(valid.headers.get('x-ratelimit-remaining')).toBe('9')
    }),
  )
})
