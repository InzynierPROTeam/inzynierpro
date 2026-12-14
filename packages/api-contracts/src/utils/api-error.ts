import { Schema } from 'effect'

import { httpStatus } from './http-status.js'

export const errorFields = <const Type extends readonly [string, ...string[]]>(...types: Type) => ({
  message: Schema.NonEmptyString,
  type: Schema.Literals(types),
})

export const BadRequestAnnotations = () => ({
  httpApiStatus: httpStatus.badRequest,
  description: 'The request was invalid or cannot be otherwise served',
})

export const UnauthorizedAnnotations = () => ({
  httpApiStatus: httpStatus.unauthorized,
  description: 'Authentication is required and has failed or has not been provided',
})

export const PaymentRequiredAnnotations = () => ({
  httpApiStatus: httpStatus.paymentRequired,
  description: 'Payment is required to proceed',
})

export const ForbiddenAnnotations = () => ({
  httpApiStatus: httpStatus.forbidden,
  description: 'The server understood the request but refuses to authorize it',
})

export const NotFoundAnnotations = () => ({
  httpApiStatus: httpStatus.notFound,
  description: 'The requested resource could not be found',
})

export const MethodNotAllowedAnnotations = () => ({
  httpApiStatus: httpStatus.methodNotAllowed,
  description: 'The method specified in the request is not allowed for the resource',
})

export const NotAcceptableAnnotations = () => ({
  httpApiStatus: httpStatus.notAcceptable,
  description:
    'The resource identified by the request is only capable of generating response entities which have content characteristics not acceptable according to the accept headers sent in the request',
})

export const ProxyAuthenticationRequiredAnnotations = () => ({
  httpApiStatus: httpStatus.proxyAuthenticationRequired,
  description: 'The client must first authenticate itself with the proxy',
})

export const RequestTimeoutAnnotations = () => ({
  httpApiStatus: httpStatus.requestTimeout,
  description: 'The server timed out waiting for the request',
})

export const ConflictAnnotations = () => ({
  httpApiStatus: httpStatus.conflict,
  description: 'The resource already exists',
})

export const GoneAnnotations = () => ({
  httpApiStatus: httpStatus.gone,
  description: 'The requested resource is no longer available and will not be available again',
})

export const LengthRequiredAnnotations = () => ({
  httpApiStatus: httpStatus.lengthRequired,
  description:
    'The request did not specify the length of its content, which is required by the requested resource',
})

export const PreconditionFailedAnnotations = () => ({
  httpApiStatus: httpStatus.preconditionFailed,
  description:
    'The server does not meet one of the preconditions that the requester put on the request',
})

export const PayloadTooLargeAnnotations = () => ({
  httpApiStatus: httpStatus.payloadTooLarge,
  description: 'The request is larger than the server is willing or able to process',
})

export const URITooLongAnnotations = () => ({
  httpApiStatus: httpStatus.uriTooLong,
  description: 'The URI provided was too long for the server to process',
})

export const UnsupportedMediaTypeAnnotations = () => ({
  httpApiStatus: httpStatus.unsupportedMediaType,
  description: 'The request entity has a media type which the server or resource does not support',
})

export const RangeNotSatisfiableAnnotations = () => ({
  httpApiStatus: httpStatus.rangeNotSatisfiable,
  description:
    'The client has asked for a portion of the file, but the server cannot supply that portion',
})

export const ExpectationFailedAnnotations = () => ({
  httpApiStatus: httpStatus.expectationFailed,
  description: 'The server cannot meet the requirements of the Expect request-header field',
})

export const UnprocessableEntityAnnotations = () => ({
  httpApiStatus: httpStatus.unprocessableContent,
  description: 'The request was well-formed but was unable to be followed due to semantic errors',
})

export const TooEarlyAnnotations = () => ({
  httpApiStatus: httpStatus.tooEarly,
  description: 'The server is unwilling to risk processing a request that might be replayed',
})

export const TooManyRequestsAnnotations = () => ({
  httpApiStatus: httpStatus.tooManyRequests,
  description: 'The user has sent too many requests in a given amount of time',
})

export const RequestHeaderFieldsTooLargeAnnotations = () => ({
  httpApiStatus: httpStatus.requestHeaderFieldsTooLarge,
  description:
    'The server is unwilling to process the request because either an individual header field, or all the header fields collectively, are too large',
})

export const UnavailableForLegalReasonsAnnotations = () => ({
  httpApiStatus: httpStatus.unavailableForLegalReasons,
  description: 'The server is denying access to the resource as a consequence of a legal demand',
})

export const InternalServerErrorAnnotations = () => ({
  httpApiStatus: httpStatus.internalServerError,
  description: "The server has encountered a situation it doesn't know how to handle",
})

export const NotImplementedAnnotations = () => ({
  httpApiStatus: httpStatus.notImplemented,
  description: 'The request method is not supported by the server and cannot be handled',
})

export const BadGatewayAnnotations = () => ({
  httpApiStatus: httpStatus.badGateway,
  description:
    'The server, while acting as a gateway or proxy, received an invalid response from the upstream server',
})

export const ServiceUnavailableAnnotations = () => ({
  httpApiStatus: httpStatus.serviceUnavailable,
  description: 'The server is not ready to handle the request',
})

export const GatewayTimeoutAnnotations = () => ({
  httpApiStatus: httpStatus.gatewayTimeout,
  description:
    'The server, while acting as a gateway or proxy, did not get a response in time from the upstream server',
})

export const HTTPVersionNotSupportedAnnotations = () => ({
  httpApiStatus: httpStatus.httpVersionNotSupported,
  description: 'The HTTP version used in the request is not supported by the server',
})

export class InvalidRequest extends Schema.TaggedError<
  InvalidRequest,
  { readonly brand: unique symbol }
>()('InvalidRequest', errorFields('invalid_request'), BadRequestAnnotations()) {}

export class RouteNotFound extends Schema.TaggedError<
  RouteNotFound,
  { readonly brand: unique symbol }
>()('RouteNotFound', errorFields('route_not_found'), NotFoundAnnotations()) {}

export class InternalServerError extends Schema.TaggedError<
  InternalServerError,
  { readonly brand: unique symbol }
>()(
  'InternalServerError',
  errorFields('internal_server_error'),
  InternalServerErrorAnnotations(),
) {}

export class RateLimitExceeded extends Schema.TaggedError<
  RateLimitExceeded,
  { readonly brand: unique symbol }
>()('RateLimitExceeded', errorFields('rate_limit_exceeded'), TooManyRequestsAnnotations()) {}
