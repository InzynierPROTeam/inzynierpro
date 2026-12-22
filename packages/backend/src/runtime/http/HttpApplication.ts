import { ByteSize, Effect, Layer } from 'effect'
import { HttpEffect, HttpIncomingMessage, HttpRouter, HttpServerResponse } from 'effect/http'
import type { Env } from '~backend/runtime/config/Environment.js'
import { ApiErrorMiddleware } from '~backend/runtime/http/ApiErrorMiddleware.js'
import { RateLimitHeadersMiddleware } from '~backend/runtime/http/RateLimit.js'
import { RequestIdMiddleware } from '~backend/runtime/http/RequestIdMiddleware.js'
import { SecureHeadersMiddleware } from '~backend/runtime/http/SecureHeadersMiddleware.js'
import { healthCheckPath } from '~backend/runtime/observability/Observability.js'

const maxRequestBodySize = ByteSize.mebibytes(2)

export const serve = <Provided, Failure, Required>(
  config: Env,
  routes: Layer.Layer<Provided, Failure, Required>,
) =>
  HttpRouter.serve(
    Layer.mergeAll(
      routes,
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
            Effect.provideService(HttpIncomingMessage.MaxBodySize, maxRequestBodySize),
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
  )
