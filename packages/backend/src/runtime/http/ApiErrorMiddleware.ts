import {
  InternalServerError,
  InvalidRequest,
  PayloadTooLarge,
  RouteNotFound,
} from '@inzpro/api-contracts/utils/api-error'
import { httpStatus } from '@inzpro/api-contracts/utils/http-status'
import { Cause, Effect, Schema } from 'effect'
import { HttpServerError, HttpServerResponse } from 'effect/http'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const FrameworkError = Schema.Union([
  InvalidRequest,
  RouteNotFound,
  PayloadTooLarge,
  InternalServerError,
])

const errorResponse = (error: typeof FrameworkError.Type, status: number) =>
  HttpServerResponse.jsonUnsafe(Schema.encodeSync(FrameworkError)(error), {
    status,
    headers: { 'cache-control': 'no-store' },
  })

const normalizeError = Effect.fn('Http.ApiErrorMiddleware.normalizeError')(function* (
  status: number,
  cause: Cause.Cause<unknown>,
) {
  switch (status) {
    case httpStatus.badRequest:
      return errorResponse(new InvalidRequest(), httpStatus.badRequest)
    case httpStatus.notFound:
      return errorResponse(new RouteNotFound(), httpStatus.notFound)
    case httpStatus.payloadTooLarge:
      return errorResponse(new PayloadTooLarge(), httpStatus.payloadTooLarge)
    default:
      yield* Effect.logError('http_internal_error', redactCause(cause))

      return errorResponse(new InternalServerError(), httpStatus.internalServerError)
  }
})

export const ApiErrorMiddleware = <E, R>(
  httpEffect: Effect.Effect<HttpServerResponse.HttpServerResponse, E, R>,
) =>
  httpEffect.pipe(
    Effect.catchCauseIf(
      cause => !Cause.hasInterruptsOnly(cause),
      cause =>
        HttpServerError.causeResponse(cause).pipe(
          Effect.flatMap(([response]) => normalizeError(response.status, cause)),
        ),
    ),
  )
