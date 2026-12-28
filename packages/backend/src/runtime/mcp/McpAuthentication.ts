import { isTeamRole } from '@inzpro/domain/common/role'
import { mcpPath } from '@inzpro/domain/modules/identity/oauth'
import { RateLimiter } from '@inzpro/redis/rate-limiter'
import { Cause, Effect, Option, Redacted } from 'effect'
import { Digest } from 'effect/crypto'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { consumeRateLimit, mcpReadPolicy } from '~backend/runtime/http/RateLimit.js'
import { redactFailure } from '~backend/runtime/observability/RedactedFailure.js'

import { CurrentStaff } from './CurrentStaff.js'
import { McpCallers } from './McpCallers.js'
import { PublicApiUrl } from './PublicApiUrl.js'

const bearerPrefix = 'Bearer '
const unauthorizedStatus = 401
const forbiddenStatus = 403
const tooManyRequestsStatus = 429
const serverErrorStatus = 500

const bearerToken = HttpServerRequest.HttpServerRequest.useSync(request =>
  Option.fromUndefinedOr(request.headers.authorization).pipe(
    Option.filter(header => header.startsWith(bearerPrefix)),
    Option.map(header => Redacted.make(header.slice(bearerPrefix.length))),
  ),
)

export const McpAuthentication = HttpRouter.middleware<{ provides: CurrentStaff }>()(
  Effect.gen(function* () {
    const mcpCallers = yield* McpCallers
    const rateLimiting = yield* Effect.context<RateLimiter | Digest.Digest>()
    const publicApiUrl = yield* PublicApiUrl

    const resourceMetadata = new URL(
      `/.well-known/oauth-protected-resource${mcpPath}`,
      publicApiUrl,
    )

    const unauthorized = HttpServerResponse.empty({
      status: unauthorizedStatus,
      headers: { 'www-authenticate': `Bearer resource_metadata="${resourceMetadata.href}"` },
    })

    const findCaller = Effect.fnUntraced(function* () {
      const token = yield* bearerToken

      return Option.isNone(token)
        ? Option.none<CurrentStaff['Service']>()
        : yield* mcpCallers.findByToken(token.value)
    })

    return httpEffect =>
      findCaller().pipe(
        Effect.flatMap(
          Option.match({
            onNone: () => Effect.succeed(unauthorized),
            onSome: caller => {
              if (!isTeamRole(caller.role)) {
                return Effect.succeed(HttpServerResponse.empty({ status: forbiddenStatus }))
              }

              return consumeRateLimit(mcpReadPolicy, 'user', caller.userId).pipe(
                Effect.provideContext(rateLimiting),
                Effect.andThen(Effect.provideService(httpEffect, CurrentStaff, caller)),
                Effect.catchTag('RateLimitExceeded', error =>
                  Effect.succeed(
                    HttpServerResponse.jsonUnsafe(error, { status: tooManyRequestsStatus }),
                  ),
                ),
              )
            },
          }),
        ),
        Effect.catchTag('InfrastructureError', error =>
          Effect.logError('MCP authentication failed', Cause.fail(redactFailure(error.cause))).pipe(
            Effect.as(HttpServerResponse.empty({ status: serverErrorStatus })),
          ),
        ),
      )
  }),
)
