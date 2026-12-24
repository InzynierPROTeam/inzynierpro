import { Context, Effect, Layer, Logger, References, Tracer } from 'effect'
import type { Env } from '~backend/runtime/config/Environment.js'
import { redactingTracer } from '~backend/runtime/observability/Observability.js'
import * as TestApi from '~backend/testing/TestApi.js'

export class Observations extends Context.Service<
  Observations,
  { readonly logs: Array<string>; readonly spans: Array<Tracer.Span> }
>()('backend/identity/testing/Observations') {}

export const observedServer = (overrides: Partial<Env> = {}) =>
  Layer.fresh(
    Layer.unwrap(
      Effect.sync(() => {
        const logs: Array<string> = []
        const spans: Array<Tracer.Span> = []

        const tracer = Tracer.make({
          span: options => {
            const span = new Tracer.NativeSpan(options)

            spans.push(span)

            return span
          },
        })

        return TestApi.configured(overrides).pipe(
          Layer.provide(
            Logger.layer([Logger.map(Logger.formatJson, line => void logs.push(line))]),
          ),
          Layer.provide(Layer.succeed(Tracer.Tracer, redactingTracer(tracer))),
          Layer.provide(Layer.succeed(References.MinimumLogLevel, 'Debug')),
          Layer.merge(Layer.succeed(Observations, { logs, spans })),
        )
      }),
    ),
  )
