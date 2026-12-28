import { layer as authLayer } from '@inzpro/auth'
import { pgPoolLayer } from '@inzpro/db/pool'
import { type Redis, type RedisError, layer as redisLayer } from '@inzpro/redis'
import { Effect, Layer, type Redacted } from 'effect'
import { env } from '~backend/runtime/config/Environment.js'
import { TestDatabase } from '~backend/testing/TestDatabase.js'
import { TestRedis } from '~backend/testing/TestRedis.js'

const connections = 3

export const authOnTestServicesUsing = (
  redis: (url: Redacted.Redacted) => Layer.Layer<Redis, RedisError>,
) =>
  Layer.fresh(
    Layer.unwrap(
      Effect.gen(function* () {
        const testDatabase = yield* TestDatabase
        const testRedis = yield* TestRedis
        const config = yield* env

        return authLayer({
          secret: config.BETTER_AUTH_SECRET,
          baseUrl: config.BETTER_AUTH_URL,
          adminUrl: config.ADMIN_URL,
          trustedOrigins: config.TRUSTED_ORIGINS,
          cookiesDomain: config.COOKIES_DOMAIN,
          trustedClientIpHeader: config.TRUSTED_CLIENT_IP_HEADER,
          google: config.GOOGLE,
        }).pipe(
          Layer.provide(pgPoolLayer({ url: testDatabase.url, maxConnections: connections })),
          Layer.provide(redis(testRedis.url)),
        )
      }),
    ),
  )

export const authOnTestServices = authOnTestServicesUsing(url => redisLayer({ url }))
