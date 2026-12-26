import { Effect, Schema } from 'effect'

import { httpStatus } from './http-status.js'

export const contractError = <const Type extends string>(type: Type, message: string) => ({
  message: Schema.NonEmptyString.pipe(Schema.withConstructorDefault(Effect.succeed(message))),
  type: Schema.Literals([type]).pipe(Schema.withConstructorDefault(Effect.succeed(type))),
})

export const BadRequestAnnotations = () => ({
  httpApiStatus: httpStatus.badRequest,
  description: 'The request was invalid or cannot be otherwise served',
})

export const UnauthorizedAnnotations = () => ({
  httpApiStatus: httpStatus.unauthorized,
  description: 'Authentication is required and has failed or has not been provided',
})

export const ForbiddenAnnotations = () => ({
  httpApiStatus: httpStatus.forbidden,
  description: 'The server understood the request but refuses to authorize it',
})

export const NotFoundAnnotations = () => ({
  httpApiStatus: httpStatus.notFound,
  description: 'The requested resource could not be found',
})

export const ConflictAnnotations = () => ({
  httpApiStatus: httpStatus.conflict,
  description: 'The request conflicts with the current state of the resource',
})

export const PayloadTooLargeAnnotations = () => ({
  httpApiStatus: httpStatus.payloadTooLarge,
  description: 'The request body is larger than the server accepts',
})

export const UnprocessableEntityAnnotations = () => ({
  httpApiStatus: httpStatus.unprocessableContent,
  description: 'The request was well-formed but was unable to be followed due to semantic errors',
})

export const TooManyRequestsAnnotations = () => ({
  httpApiStatus: httpStatus.tooManyRequests,
  description: 'The user has sent too many requests in a given amount of time',
})

export const InternalServerErrorAnnotations = () => ({
  httpApiStatus: httpStatus.internalServerError,
  description: "The server has encountered a situation it doesn't know how to handle",
})

export const ServiceUnavailableAnnotations = () => ({
  httpApiStatus: httpStatus.serviceUnavailable,
  description: 'A service the request depends on did not answer',
})

export class InvalidRequest extends Schema.TaggedError<
  InvalidRequest,
  { readonly brand: unique symbol }
>()(
  'InvalidRequest',
  contractError('invalid_request', 'The request contains invalid data.'),
  BadRequestAnnotations(),
) {}

export class RouteNotFound extends Schema.TaggedError<
  RouteNotFound,
  { readonly brand: unique symbol }
>()(
  'RouteNotFound',
  contractError('route_not_found', 'The requested API route was not found.'),
  NotFoundAnnotations(),
) {}

export class PayloadTooLarge extends Schema.TaggedError<
  PayloadTooLarge,
  { readonly brand: unique symbol }
>()(
  'PayloadTooLarge',
  contractError('payload_too_large', 'The request body is too large.'),
  PayloadTooLargeAnnotations(),
) {}

export class InternalServerError extends Schema.TaggedError<
  InternalServerError,
  { readonly brand: unique symbol }
>()(
  'InternalServerError',
  contractError(
    'internal_server_error',
    'An unexpected server error occurred. Please try again later.',
  ),
  InternalServerErrorAnnotations(),
) {}

export class RateLimitExceeded extends Schema.TaggedError<
  RateLimitExceeded,
  { readonly brand: unique symbol }
>()(
  'RateLimitExceeded',
  contractError('rate_limit_exceeded', 'Too many requests. Please try again later.'),
  TooManyRequestsAnnotations(),
) {}
