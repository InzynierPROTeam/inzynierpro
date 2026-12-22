import { layer as AuthLayer } from '@inzpro/auth'
import { databaseLayer } from '@inzpro/db'
import { pgPoolLayer } from '@inzpro/db/pool'
import { layer as RedisLayer, type Redis } from '@inzpro/redis'
import { layer as RateLimiterLayer, type RateLimiter } from '@inzpro/redis/rate-limiter'
import { Layer } from 'effect'
import { Digest, SecureRandom } from 'effect/crypto'
import { adminBootstrapToken, fileStorage, httpRoutes } from '~backend/layers.js'
import type { Env } from '~backend/runtime/config/Environment.js'
import * as HttpApplication from '~backend/runtime/http/HttpApplication.js'
import { TrustedClientIpHeader } from '~backend/runtime/http/RateLimit.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { untracedRequestsLayer } from '~backend/runtime/observability/Observability.js'

export { env, type Env } from '~backend/runtime/config/Environment.js'

export { EmailLocal, EmailResend, EmailTest } from '~backend/runtime/email/EmailDelivery.js'

const defaultQueryConnections = 20
const defaultAuthConnections = 10

export type HttpServerOptions = {
  readonly rateLimiterLayer?: Layer.Layer<RateLimiter, never, Redis>
  readonly maxDatabaseConnections?: number
}

export const httpServerLayer = (
  config: Env,
  { rateLimiterLayer = RateLimiterLayer, maxDatabaseConnections }: HttpServerOptions = {},
) => {
  const database = {
    url: config.DATABASE_URL,
    maxConnections: maxDatabaseConnections ?? defaultQueryConnections,
  }

  const authDatabase = {
    url: config.DATABASE_URL,
    maxConnections: maxDatabaseConnections ?? defaultAuthConnections,
  }

  return HttpApplication.serve(config, httpRoutes).pipe(
    Layer.provide(
      AuthLayer({
        secret: config.BETTER_AUTH_SECRET,
        baseUrl: config.BETTER_AUTH_URL,
        trustedOrigins: config.TRUSTED_ORIGINS,
        cookiesDomain: config.COOKIES_DOMAIN,
        trustedClientIpHeader: config.TRUSTED_CLIENT_IP_HEADER,
        google: config.GOOGLE,
      }),
    ),
    Layer.provide(rateLimiterLayer),
    Layer.provideMerge(
      Layer.mergeAll(
        pgPoolLayer(authDatabase),
        jobQueueStoreLayer().pipe(Layer.provideMerge(databaseLayer(database))),
        RedisLayer({ url: config.REDIS_URL }),
        fileStorage(config),
      ),
    ),
    Layer.provide([
      SecureRandom.layerWebCrypto,
      Digest.layerWebCrypto,
      untracedRequestsLayer,
      Layer.succeed(TrustedClientIpHeader, config.TRUSTED_CLIENT_IP_HEADER),
      adminBootstrapToken(config),
    ]),
  )
}
