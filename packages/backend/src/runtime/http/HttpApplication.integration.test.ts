import { expect } from '@effect/vitest'
import { httpStatus } from '@inzpro/api-contracts/utils/http-status'
import { bytesPerMebibyte } from '@inzpro/domain/common/bytes'
import { Effect, Layer, Logger, References, Tracer } from 'effect'
import { HttpBody, HttpClient } from 'effect/http'
import { redactingTracer } from '~backend/runtime/observability/Observability.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as TestApi from '~backend/testing/TestApi.js'

const overLimit = 'a'.repeat(3 * bytesPerMebibyte)

const oversized = (body: Readonly<Record<string, string>>) =>
  HttpBody.text(JSON.stringify({ ...body, padding: overLimit }), 'application/json')

integration('the size of a request body', it => {
  it.effect('rejects a body over the limit with the contract error', () =>
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient

      const response = yield* httpClient.post('/api/v1/admin/bootstrap', { body: oversized({}) })

      expect(response.status).toBe(httpStatus.payloadTooLarge)
      expect(response.headers['cache-control']).toBe('no-store')
      expect(yield* response.json).toMatchObject({ type: 'payload_too_large' })
    }),
  )

  it.effect('applies the same limit to the authentication routes', () =>
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient

      const response = yield* httpClient.post('/api/v1/auth/email-otp/send-verification-otp', {
        headers: { origin: 'http://localhost:8001' },
        body: oversized({ email: 'limit@example.com', type: 'sign-in' }),
      })

      expect(response.status).toBe(httpStatus.payloadTooLarge)
    }),
  )
})

const releaseSha = '1234567890abcdef1234567890abcdef12345678'
const traceId = '4bf92f3577b34da6a3ce929d0e0e4736'

integration('a served request', it => {
  it.effect('is answered with the headers every response carries', () =>
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient

      const response = yield* httpClient.get('/api/v1/health-check', {
        headers: { origin: 'http://localhost:8001' },
      })

      expect(response.headers).toMatchObject({
        'x-release-sha': releaseSha,
        'cache-control': 'no-store',
        'access-control-allow-origin': 'http://localhost:8001',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
      })
      expect(response.headers['x-request-id']).toMatch(/^[0-9a-f]{32}$/)

      const unknown = yield* httpClient.get('/api/v2/health-check')

      expect(unknown.status).toBe(httpStatus.notFound)
      expect(yield* unknown.json).toMatchObject({ type: 'route_not_found' })
    }).pipe(
      Effect.provide(Layer.fresh(TestApi.configured({ RELEASE_SHA: releaseSha })), {
        local: true,
      }),
    ),
  )

  it.effect('continues the trace of the client and logs no query values or credentials', () =>
    Effect.gen(function* () {
      const logs: Array<string> = []
      const spans: Array<Tracer.Span> = []

      const tracer = redactingTracer(
        Tracer.make({
          span: options => {
            const span = new Tracer.NativeSpan(options)

            spans.push(span)

            return span
          },
        }),
      )

      const recorded = TestApi.configured({}).pipe(
        Layer.provide(Logger.layer([Logger.map(Logger.formatJson, line => logs.push(line))])),
        Layer.provide(Layer.succeed(Tracer.Tracer, tracer)),
        Layer.provide(Layer.succeed(References.MinimumLogLevel, 'Info')),
      )

      yield* Effect.gen(function* () {
        const httpClient = yield* HttpClient.HttpClient

        yield* httpClient.get('/api/v1/health-check?code=private-query-value', {
          headers: {
            authorization: 'Bearer private-header-value',
            cookie: 'private-cookie-value',
          },
        })

        const traced = yield* httpClient.get('/api/v1/route-without-handler', {
          headers: { traceparent: `00-${traceId}-00f067aa0ba902b7-01` },
        })

        expect(traced.headers['x-request-id']).toBe(traceId)
      }).pipe(
        Effect.provideService(HttpClient.TracerPropagationEnabled, false),
        Effect.provide(Layer.fresh(recorded), { local: true }),
      )

      const completion = logs.find(line => line.includes('Sent HTTP response'))

      expect(completion).toContain('http.method')
      expect(completion).toContain('http.status')

      for (const secret of [
        'private-query-value',
        'private-header-value',
        'private-cookie-value',
      ]) {
        expect(logs.join('\n')).not.toContain(secret)
      }

      const serverSpan = spans.find(span => span.traceId === traceId && span.kind === 'server')

      expect(serverSpan).toBeDefined()
      expect(serverSpan?.attributes.has('client.address')).toBe(false)
    }),
  )
})
