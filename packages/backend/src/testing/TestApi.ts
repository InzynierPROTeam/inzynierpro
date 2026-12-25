import { NodeHttpServer } from '@effect/platform-node'
import { Effect, Layer, Option, References } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { httpServerLayer } from '~backend/http.js'
import { type Env, env } from '~backend/runtime/config/Environment.js'

import { BusinessClock } from './BusinessClock.js'
import { TestBucket } from './TestBucket.js'
import { TestDatabase } from './TestDatabase.js'
import { TestMailbox } from './TestMailbox.js'
import { patientRedisCommands, TestRedis } from './TestRedis.js'

const testPoolSize = 5

const server = (overrides: Partial<Env>) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const testDatabase = yield* TestDatabase
      const testRedis = yield* TestRedis
      const testBucket = yield* TestBucket
      const config = yield* env

      return httpServerLayer({
        ...config,
        DATABASE_URL: testDatabase.url,
        DATABASE_POOL_SIZE: testPoolSize,
        AUTH_DATABASE_POOL_SIZE: testPoolSize,
        REDIS_URL: testRedis.url,
        FILE_STORAGE: testBucket.config,
        TRUSTED_CLIENT_IP_HEADER: Option.some('x-forwarded-for'),
        ...overrides,
      })
    }),
  )

export const configured = (overrides: Partial<Env>) =>
  server(overrides).pipe(
    Layer.provideMerge(NodeHttpServer.layerTest),
    Layer.provide(patientRedisCommands),
  )

export const layer = configured({}).pipe(
  Layer.provideMerge(Layer.mergeAll(TestMailbox.layer, BusinessClock.layer)),
  Layer.provideMerge(Layer.mergeAll(TestDatabase.layer, TestRedis.layer, TestBucket.layer)),
  Layer.provideMerge(SecureRandom.layerWebCrypto),
  Layer.provide(Layer.succeed(References.MinimumLogLevel, 'Warn')),
)
