import { createServer } from 'node:http'

import { NodeHttpServer } from '@effect/platform-node'
import { layer as AuthLayer } from '@inzpro/auth'
import { databaseLayer } from '@inzpro/db'
import { pgPoolLayer } from '@inzpro/db/pool'
import { layer as RedisLayer, type Redis } from '@inzpro/redis'
import { layer as RateLimiterLayer, type RateLimiter } from '@inzpro/redis/rate-limiter'
import { Effect, Layer } from 'effect'
import { Digest, SecureRandom } from 'effect/crypto'
import { HttpEffect, HttpRouter, HttpServerResponse } from 'effect/http'
import * as Api from '~api/api.js'
import { EmailLocal, EmailResend, EmailTest } from '~api/lib/email.js'
import { env, type Env } from '~api/lib/env.js'
import { jobQueueStoreLayer } from '~api/lib/job-queue.js'
import {
  processTelemetryLayer,
  untracedRequestsLayer,
  healthCheckPath,
} from '~api/lib/observability.js'
import { RateLimitHeadersMiddleware, TrustedClientIpHeader } from '~api/lib/rate-limit.js'
import { ApiErrorMiddleware } from '~api/middleware/api-error.js'
import { RequestIdMiddleware } from '~api/middleware/request-id.js'
import { SecureHeadersMiddleware } from '~api/middleware/secure-headers.js'
import { AuthHttp } from '~api/modules/identity/http/handlers.js'
import * as FileStorageS3 from '~api/modules/learning-content/infrastructure/file-storage.service.s3.js'
import { AdminBootstrapToken } from '~api/modules/staff/http/bootstrap.handlers.js'

export type HttpServerOptions = {
  readonly rateLimiterLayer?: Layer.Layer<RateLimiter, never, Redis>
  readonly maxDatabaseConnections?: number
}

export const httpServerLayer = (
  config: Env,
  { rateLimiterLayer = RateLimiterLayer, maxDatabaseConnections }: HttpServerOptions = {},
) => {
  const database = { url: config.DATABASE_URL, maxConnections: maxDatabaseConnections }

  return HttpRouter.serve(
    Layer.mergeAll(
      Api.layer,
      AuthHttp,
      HttpRouter.cors({
        allowedOrigins: config.TRUSTED_ORIGINS,
        allowedMethods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowedHeaders: ['content-type', 'traceparent', 'b3'],
        exposedHeaders: [
          'x-request-id',
          'x-retry-after',
          'retry-after',
          'x-ratelimit-limit',
          'x-ratelimit-remaining',
          'x-ratelimit-reset',
        ],
        credentials: true,
      }),
      HttpRouter.middleware(
        app =>
          app.pipe(
            ApiErrorMiddleware,
            RateLimitHeadersMiddleware,
            RequestIdMiddleware,
            SecureHeadersMiddleware,
            HttpEffect.withPreResponseHandler((request, response) =>
              Effect.succeed(
                request.url.split('?')[0] === healthCheckPath
                  ? HttpServerResponse.setHeaders(response, {
                      'x-release-sha': config.RELEASE_SHA,
                      'cache-control': 'no-store',
                    })
                  : response,
              ),
            ),
          ),
        { global: true },
      ),
    ),
    { disableLogger: false },
  ).pipe(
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
        pgPoolLayer(database),
        jobQueueStoreLayer().pipe(Layer.provideMerge(databaseLayer(database))),
        RedisLayer({ url: config.REDIS_URL }),
        FileStorageS3.configured(config.FILE_STORAGE),
      ),
    ),
    Layer.provide([
      SecureRandom.layerWebCrypto,
      Digest.layerWebCrypto,
      untracedRequestsLayer,
      Layer.succeed(TrustedClientIpHeader, config.TRUSTED_CLIENT_IP_HEADER),
      Layer.succeed(AdminBootstrapToken, config.ADMIN_BOOTSTRAP_TOKEN),
    ]),
  )
}

const emailLayers = {
  development: EmailLocal,
  test: EmailTest,
  production: EmailResend,
}

export const layer = Layer.unwrap(
  Effect.map(env, config =>
    httpServerLayer(config).pipe(
      Layer.provide(
        Layer.mergeAll(
          emailLayers[config.NODE_ENV],
          NodeHttpServer.layer(createServer, { port: config.PORT }),
          processTelemetryLayer('inzpro-api', config),
        ),
      ),
    ),
  ),
)
