import {
  InternalServerError,
  InvalidRequest,
  RouteNotFound,
} from '@inzpro/api-contracts/utils/api-error'
import { httpStatus } from '@inzpro/api-contracts/utils/http-status'
import { Cause, Effect, Schema } from 'effect'
import { HttpServerError, HttpServerResponse } from 'effect/http'

const FrameworkError = Schema.Union([InvalidRequest, RouteNotFound, InternalServerError])

const errorResponse = (error: typeof FrameworkError.Type, status: number) =>
  HttpServerResponse.jsonUnsafe(Schema.encodeSync(FrameworkError)(error), {
    status,
    headers: { 'cache-control': 'no-store' },
  })

const normalizeError = Effect.fn('Http.normalizeError')(function* (
  status: number,
  cause: Cause.Cause<unknown>,
) {
  switch (status) {
    case httpStatus.badRequest:
      return errorResponse(
        new InvalidRequest({
          type: 'invalid_request',
          message: 'The request contains invalid data.',
        }),
        httpStatus.badRequest,
      )
    case httpStatus.notFound:
      return errorResponse(
        new RouteNotFound({
          type: 'route_not_found',
          message: 'The requested API route was not found.',
        }),
        httpStatus.notFound,
      )
    default:
      yield* Effect.logError('http_internal_error', cause)

      return errorResponse(
        new InternalServerError({
          type: 'internal_server_error',
          message: 'An unexpected server error occurred. Please try again later.',
        }),
        httpStatus.internalServerError,
      )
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
