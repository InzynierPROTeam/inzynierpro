import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  AccountReadLimit,
  AccountWriteLimit,
  AdminBootstrapLimit,
  PublicReadLimit,
  SubmissionAttemptLimit,
} from '@inzpro/api-contracts/middleware/rate-limit/api'
import { RateLimitExceeded } from '@inzpro/api-contracts/utils/api-error'
import { RateLimiter, type RateLimitResult } from '@inzpro/redis/rate-limiter'
import { Context, type Duration, Effect, Layer, Option } from 'effect'
import { Digest } from 'effect/crypto'
import { Headers, HttpEffect, HttpServerRequest, HttpServerResponse } from 'effect/http'
import type { HttpApiMiddleware } from 'effect/http-api'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { redactFailure } from '~backend/runtime/observability/RedactedFailure.js'

export type RateLimitPolicy = {
  readonly name: string
  readonly limit: number
  readonly window: Duration.Input
  readonly whenStoreUnavailable: 'allow' | 'reject'
}

const keyHashLength = 32
const allowRequest: RateLimitPolicy['whenStoreUnavailable'] = 'allow'

const publicRead: RateLimitPolicy = {
  name: 'public-read',
  limit: 120,
  window: '1 minute',
  whenStoreUnavailable: 'allow',
}

const adminBootstrap: RateLimitPolicy = {
  name: 'admin-bootstrap',
  limit: 5,
  window: '15 minutes',
  whenStoreUnavailable: 'reject',
}

export const accountReadPolicy: RateLimitPolicy = {
  name: 'account-read',
  limit: 300,
  window: '1 minute',
  whenStoreUnavailable: 'allow',
}

export const accountWritePolicy: RateLimitPolicy = {
  name: 'account-write',
  limit: 30,
  window: '1 minute',
  whenStoreUnavailable: 'reject',
}

export const mcpReadPolicy: RateLimitPolicy = {
  name: 'mcp-read',
  limit: 600,
  window: '1 minute',
  whenStoreUnavailable: 'allow',
}

export const mcpWritePolicy: RateLimitPolicy = {
  name: 'mcp-write',
  limit: 30,
  window: '1 minute',
  whenStoreUnavailable: 'reject',
}

export const TrustedClientIpHeader = Context.Reference<Option.Option<string>>(
  'backend/runtime/http/TrustedClientIpHeader',
  { defaultValue: Option.none },
)

const respondWithHeaders = (headers: Readonly<Record<string, string>>) =>
  HttpEffect.appendPreResponseHandler((_request, response) =>
    Effect.succeed(HttpServerResponse.setHeaders(response, headers)),
  )

const limitHeaders = ({ limit, remaining, resetAtUnixSeconds }: RateLimitResult) => ({
  'x-ratelimit-limit': String(limit),
  'x-ratelimit-remaining': String(remaining),
  'x-ratelimit-reset': String(resetAtUnixSeconds),
})

const hashed = (value: string) =>
  Effect.flatMap(Digest.Digest, digest =>
    digest.digestHex(Digest.sha256, new TextEncoder().encode(value)),
  ).pipe(Effect.map(hex => hex.slice(0, keyHashLength)))

export const takeRateLimit = Effect.fn('Http.RateLimit.consume')(function* (
  policy: RateLimitPolicy,
  dimension: 'ip' | 'user',
  subject: string,
) {
  const rateLimiter = yield* RateLimiter

  yield* Effect.annotateCurrentSpan({
    'app.rate_limit.policy': policy.name,
    'app.rate_limit.dimension': dimension,
  })

  const subjectHash = yield* hashed(subject).pipe(Effect.orDie)

  return yield* rateLimiter
    .consume({
      key: `rate-limit:${policy.name}:${dimension}:${subjectHash}`,
      limit: policy.limit,
      window: policy.window,
    })
    .pipe(
      Effect.asSome,
      Effect.catchTags({
        RateLimiterStoreError: error =>
          policy.whenStoreUnavailable === allowRequest
            ? Effect.logWarning(
                'Rate limiter unavailable; request allowed',
                redactFailure(error),
              ).pipe(
                Effect.annotateLogs('app.rate_limit.policy', policy.name),
                Effect.andThen(
                  Effect.annotateCurrentSpan('app.rate_limit.store_unavailable', true),
                ),
                Effect.as(Option.none<RateLimitResult>()),
              )
            : Effect.fail(new InfrastructureError({ service: 'RateLimiter', cause: error })),
        RateLimitExceeded: exceeded =>
          Effect.logInfo('Rate limit exceeded').pipe(
            Effect.annotateLogs({
              'app.rate_limit.policy': policy.name,
              'app.rate_limit.dimension': dimension,
            }),
            Effect.andThen(Effect.annotateCurrentSpan('app.rate_limit.exceeded', true)),
            Effect.andThen(Effect.fail(exceeded)),
          ),
      }),
    )
})

export const consumeRateLimit = (
  policy: RateLimitPolicy,
  dimension: 'ip' | 'user',
  subject: string,
) =>
  takeRateLimit(policy, dimension, subject).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.void,
        onSome: result => respondWithHeaders(limitHeaders(result)),
      }),
    ),
    Effect.catchTags({
      InfrastructureError: error => Effect.die(error),
      RateLimitExceeded: exceeded =>
        respondWithHeaders({
          ...limitHeaders({
            limit: exceeded.limit,
            remaining: 0,
            resetAtUnixSeconds: exceeded.resetAtUnixSeconds,
          }),
          'retry-after': String(exceeded.retryAfterSeconds),
        }).pipe(Effect.andThen(Effect.fail(new RateLimitExceeded()))),
    }),
  )

const clientAddress = (trustedHeader: Option.Option<string>) =>
  Effect.map(HttpServerRequest.HttpServerRequest, httpServerRequest =>
    Option.flatMap(trustedHeader, name => Headers.get(httpServerRequest.headers, name)).pipe(
      Option.map(value => value.trim()),
      Option.orElse(() => httpServerRequest.remoteAddress),
      Option.getOrElse(() => 'unknown'),
    ),
  )

type ClientLimit = HttpApiMiddleware.HttpApiMiddleware<never, typeof RateLimitExceeded, never>

type AccountLimit = HttpApiMiddleware.HttpApiMiddleware<
  never,
  typeof RateLimitExceeded,
  CurrentUser
>

const rateLimitServices = Effect.context<RateLimiter | Digest.Digest>()

const limitClient = <Id>(middleware: Context.Key<Id, ClientLimit>, policy: RateLimitPolicy) =>
  Layer.effect(
    middleware,
    Effect.gen(function* () {
      const services = yield* rateLimitServices
      const trustedClientIpHeader = yield* TrustedClientIpHeader

      const limit: ClientLimit = httpEffect =>
        clientAddress(trustedClientIpHeader).pipe(
          Effect.flatMap(address => consumeRateLimit(policy, 'ip', address)),
          Effect.provideContext(services),
          Effect.andThen(httpEffect),
        )

      return limit
    }),
  )

export const limitByUser = (policy: RateLimitPolicy) =>
  CurrentUser.pipe(Effect.flatMap(user => consumeRateLimit(policy, 'user', user.id)))

const limitAccount = <Id>(middleware: Context.Key<Id, AccountLimit>, policy: RateLimitPolicy) =>
  Layer.effect(
    middleware,
    Effect.gen(function* () {
      const services = yield* rateLimitServices

      const limit: AccountLimit = httpEffect =>
        limitByUser(policy).pipe(Effect.provideContext(services), Effect.andThen(httpEffect))

      return limit
    }),
  )

const limitSubmissionAttempts = Layer.effect(
  SubmissionAttemptLimit,
  Effect.gen(function* () {
    const services = yield* rateLimitServices

    const limit: AccountLimit = (httpEffect, { endpoint }) =>
      limitByUser({ ...accountWritePolicy, name: `attempt:${endpoint.identifier}` }).pipe(
        Effect.provideContext(services),
        Effect.andThen(httpEffect),
      )

    return limit
  }),
)

export const layer = Layer.mergeAll(
  limitClient(PublicReadLimit, publicRead),
  limitClient(AdminBootstrapLimit, adminBootstrap),
  limitAccount(AccountReadLimit, accountReadPolicy),
  limitAccount(AccountWriteLimit, accountWritePolicy),
  limitSubmissionAttempts,
)
