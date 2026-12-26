import {
  Cause,
  Context,
  Effect,
  Formatter,
  Layer,
  Logger,
  Option,
  References,
  Tracer,
} from 'effect'
import { FetchHttpClient, HttpMiddleware, type HttpServerRequest } from 'effect/http'
import {
  OtlpLogger,
  OtlpMetrics,
  OtlpResource,
  OtlpSerialization,
  OtlpTracer,
} from 'effect/observability'
import { oneOffEnv, type ProcessEnv } from '~backend/runtime/config/Environment.js'

import { redactCause } from './RedactedFailure.js'

export const healthCheckPath = '/api/v1/health-check'
export const workerHealthCheckPath = `${healthCheckPath}/worker`
const preflightMethod = 'OPTIONS'
const productionEnvironment = 'production'

// EXTERNAL: Effect records the raw peer IP in the client.address span attribute.
const sensitiveAttribute =
  /(^|\.)(email|password|token|secret|otp|cookie|authorization)$|^(client|network\.peer)\.address$/

export const isSensitiveAttribute = (key: string) => sensitiveAttribute.test(key)

export const redactingTracer = (tracer: Tracer.Tracer): Tracer.Tracer =>
  Tracer.make({
    span: options => {
      const span = tracer.span(options)
      const attribute = span.attribute.bind(span)

      span.attribute = (key, value) => {
        if (!isSensitiveAttribute(key)) {
          attribute(key, value)
        }
      }

      return span
    },
    context: tracer.context,
  })

export const untracedRequestsLayer = Layer.succeed(
  HttpMiddleware.TracerDisabledWhen,
  (request: HttpServerRequest.HttpServerRequest) =>
    request.method === preflightMethod || request.url.startsWith(healthCheckPath),
)

type ServiceResource = {
  readonly serviceName: string
  readonly serviceVersion?: string
}

// EXTERNAL: Effect skips span bookkeeping for Tracer.nativeTracer; preserve its identity.
const tracerLayer = (resource: ServiceResource) =>
  Layer.effect(
    Tracer.Tracer,
    Effect.map(Effect.tracer, tracer =>
      tracer === Tracer.nativeTracer ? tracer : redactingTracer(tracer),
    ),
  ).pipe(Layer.provide(OtlpTracer.layerFromConfig({ resource })))

export const observabilityLayer = (
  resource: ServiceResource,
  stdoutLoggers: ReadonlyArray<Logger.Logger<unknown, unknown>>,
) =>
  Layer.mergeAll(
    tracerLayer(resource),
    OtlpMetrics.layerFromConfig({ resource }),
    OtlpLogger.layerFromConfig({ resource }).pipe(
      Layer.provideMerge(stdoutLoggers.length === 0 ? Layer.empty : Logger.layer(stdoutLoggers)),
    ),
  ).pipe(Layer.provide([OtlpSerialization.layerJson, FetchHttpClient.layer]))

const jsonLogger = (processFields: Record<string, string>) =>
  Logger.withConsoleLog(
    Logger.make(options =>
      Formatter.formatJson({
        ...processFields,
        ...Option.match(Context.getOption(options.fiber.context, Tracer.ParentSpan), {
          onNone: () => ({}),
          onSome: ({ traceId }) => ({ traceId }),
        }),
        ...Logger.formatStructured.log(options),
      }),
    ),
  )

export const processTelemetryLayer = (
  serviceName: string,
  config: Pick<ProcessEnv, 'NODE_ENV' | 'LOG_LEVEL' | 'RELEASE_SHA'>,
) =>
  Layer.unwrap(
    Effect.map(OtlpResource.fromConfig({ serviceName }), configured => {
      const configuredValue = (key: string) =>
        configured.attributes.find(attribute => attribute.key === key)?.value.stringValue

      const serviceVersion = configuredValue('service.version') ?? config.RELEASE_SHA

      return Layer.mergeAll(
        observabilityLayer(
          { serviceName, serviceVersion },
          config.NODE_ENV === productionEnvironment
            ? [
                jsonLogger({
                  'service.name': serviceName,
                  'service.version': serviceVersion,
                  'deployment.environment.name':
                    configuredValue('deployment.environment.name') ?? config.NODE_ENV,
                }),
              ]
            : [],
        ),
        Layer.succeed(References.MinimumLogLevel, config.LOG_LEVEL),
      )
    }),
  )

const oneOffTelemetryLayer = (serviceName: string) =>
  Layer.unwrap(Effect.map(oneOffEnv, config => processTelemetryLayer(serviceName, config))).pipe(
    Layer.catchCause(() =>
      Layer.effectDiscard(Effect.logWarning('Telemetry is off: its settings are invalid')),
    ),
  )

export const asOneOffProcess =
  (serviceName: string) =>
  <Value, Failure, Services>(process: Effect.Effect<Value, Failure, Services>) =>
    process.pipe(
      Effect.tapCauseIf(
        cause => !Cause.hasInterruptsOnly(cause),
        cause => Effect.logError('Process failed', redactCause(cause)),
      ),
      Effect.provide(oneOffTelemetryLayer(serviceName)),
    )
