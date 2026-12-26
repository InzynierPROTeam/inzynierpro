import { InternalFailures } from '@inzpro/api-contracts/middleware/internal-failures/api'
import { InternalServerError } from '@inzpro/api-contracts/utils/api-error'
import { Cause, Effect, Layer } from 'effect'
import type { HttpServerResponse } from 'effect/http'
import { HttpApiMiddleware } from 'effect/http-api'
import type { unhandled } from 'effect/Types'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { redactFailure } from '~backend/runtime/observability/RedactedFailure.js'

export class InfrastructureBoundary extends HttpApiMiddleware.Service<InfrastructureBoundary>()(
  'backend/runtime/InfrastructureBoundary',
  { error: [InfrastructureError, InternalServerError] },
) {}

const boundary = Layer.succeed(InfrastructureBoundary, (httpEffect, { endpoint, group }) =>
  Effect.catchIf(
    // SAFETY: handlers behind this boundary may fail with its declared InfrastructureError, which HttpApiBuilder types as unhandled.
    httpEffect as Effect.Effect<
      HttpServerResponse.HttpServerResponse,
      InfrastructureError | unhandled
    >,
    error => error instanceof InfrastructureError,
    error =>
      Effect.logError('Infrastructure failure', Cause.fail(redactFailure(error.cause))).pipe(
        Effect.annotateLogs({
          'error.type': error.service,
          'http.endpoint': `${group.identifier}.${endpoint.identifier}`,
        }),
        Effect.andThen(Effect.annotateCurrentSpan('error.type', error.service)),
        Effect.andThen(Effect.fail(new InternalServerError())),
      ),
  ),
)

const internalFailures = Layer.succeed(InternalFailures, httpEffect => httpEffect)

export const layer = Layer.merge(boundary, internalFailures)
