import { layer as AuthLayer } from '@inzpro/auth'
import { databaseLayer } from '@inzpro/db'
import { pgPoolLayer } from '@inzpro/db/pool'
import { layer as RedisLayer } from '@inzpro/redis'
import { layer as RateLimiterLayer } from '@inzpro/redis/rate-limiter'
import { Layer } from 'effect'
import { Digest, SecureRandom } from 'effect/crypto'
import { FetchHttpClient, type HttpClient } from 'effect/http'
import { adminBootstrapToken, fileStorage, httpRoutes } from '~backend/layers.js'
import type { Env } from '~backend/runtime/config/Environment.js'
import { ServedRelease } from '~backend/runtime/http/HealthHandlers.js'
import * as HttpApplication from '~backend/runtime/http/HttpApplication.js'
import { TrustedClientIpHeader } from '~backend/runtime/http/RateLimit.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { PublicApiUrl } from '~backend/runtime/mcp/PublicApiUrl.js'
import { untracedRequestsLayer } from '~backend/runtime/observability/Observability.js'

export { env, type Env } from '~backend/runtime/config/Environment.js'

export { EmailLocal, EmailResend, EmailTest } from '~backend/runtime/email/EmailDelivery.js'

export const httpServerLayer = (
  config: Env,
  eliHttp: Layer.Layer<HttpClient.HttpClient> = Layer.fresh(FetchHttpClient.layer),
) => {
  const database = {
    url: config.DATABASE_URL,
    maxConnections: config.DATABASE_POOL_SIZE,
  }

  const authDatabase = {
    url: config.DATABASE_URL,
    maxConnections: config.AUTH_DATABASE_POOL_SIZE,
  }

  return HttpApplication.serve(config, httpRoutes).pipe(
    Layer.provide(eliHttp),
    Layer.provide(
      AuthLayer({
        secret: config.BETTER_AUTH_SECRET,
        baseUrl: config.BETTER_AUTH_URL,
        adminUrl: config.ADMIN_URL,
        trustedOrigins: config.TRUSTED_ORIGINS,
        cookiesDomain: config.COOKIES_DOMAIN,
        trustedClientIpHeader: config.TRUSTED_CLIENT_IP_HEADER,
        google: config.GOOGLE,
      }),
    ),
    Layer.provide(RateLimiterLayer),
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
      Layer.succeed(ServedRelease, config.RELEASE_SHA),
      Layer.succeed(PublicApiUrl, config.BETTER_AUTH_URL),
      adminBootstrapToken(config),
    ]),
  )
}
