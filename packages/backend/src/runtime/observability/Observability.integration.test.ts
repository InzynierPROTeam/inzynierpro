import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { Schema } from 'effect'
import { type Config, ConfigProvider, Console, Effect, Exit, Layer, References } from 'effect'
import { HttpMiddleware, HttpServer, HttpServerRequest } from 'effect/http'
import {
  HttpApi,
  HttpApiBuilder,
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiTest,
} from 'effect/http-api'
import { Migrator, SqlError } from 'effect/sql'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { databaseLayerFromConfig } from '~backend/runtime/database/DatabaseLayer.js'
import { migrate } from '~backend/runtime/database/Migrator.js'
import * as InfrastructureBoundary from '~backend/runtime/http/InfrastructureBoundary.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  asOneOffProcess,
  isSensitiveAttribute,
  observabilityLayer,
  processTelemetryLayer,
  untracedRequestsLayer,
} from './Observability.js'

const ProbeApi = HttpApi.make('probe')
  .add(HttpApiGroup.make('Probe').add(HttpApiEndpoint.get('Read', '/probe')))
  .middleware(InfrastructureBoundary.InfrastructureBoundary)

const received: Array<{ readonly path: string; readonly body: string }> = []

const collector = createServer((request, response) => {
  let body = ''

  request.on('data', (chunk: Buffer) => (body += chunk.toString()))
  request.on('end', () => {
    received.push({ path: request.url ?? '', body })
    response.writeHead(200, { 'content-type': 'application/json' }).end('{}')
  })
})

let endpoint: string

beforeAll(async () => {
  await new Promise<void>(resolve => collector.listen(0, '127.0.0.1', resolve))
  // SAFETY: a server listening on a TCP host and port reports an AddressInfo.
  endpoint = `http://127.0.0.1:${(collector.address() as AddressInfo).port}`
})

afterAll(() => new Promise(resolve => collector.close(resolve)))

const exportedTo = (path: string) =>
  received.flatMap(entry => (entry.path === path ? [entry.body] : [])).join('\n')

test('sensitive attribute names are recognised without catching ordinary ones', () => {
  expect(isSensitiveAttribute('client.address')).toBe(true)
  expect(isSensitiveAttribute('user.email')).toBe(true)
  expect(isSensitiveAttribute('app.sign_in.otp')).toBe(true)
  expect(isSensitiveAttribute('user.id')).toBe(false)
  expect(isSensitiveAttribute('http.response.status_code')).toBe(false)
  expect(isSensitiveAttribute('server.address')).toBe(false)
})

test.each([
  { method: 'OPTIONS', path: '/api/v1/preparation', untraced: true },
  { method: 'GET', path: '/api/v1/health-check', untraced: true },
  { method: 'GET', path: '/api/v1/preparation', untraced: false },
])('$method $path is left out of the traces: $untraced', async ({ method, path, untraced }) => {
  const isUntraced = await Effect.runPromise(
    HttpMiddleware.TracerDisabledWhen.pipe(Effect.provide(untracedRequestsLayer)),
  )

  const request = new Request(`http://localhost${path}`, { method })

  expect(isUntraced(HttpServerRequest.fromWeb(request).modify({ url: path }))).toBe(untraced)
})

test('a process logs from the level it is configured with', async () => {
  const level = await Effect.runPromise(
    Effect.service(References.MinimumLogLevel).pipe(
      Effect.provide(
        processTelemetryLayer('inzpro-worker', {
          NODE_ENV: 'test',
          LOG_LEVEL: 'Warn',
          RELEASE_SHA: 'abc123',
        }),
      ),
    ),
  )

  expect(level).toBe('Warn')
})

test.each([
  { variables: {}, environment: 'production', version: 'abc123' },
  {
    variables: {
      OTEL_SERVICE_VERSION: 'local',
      OTEL_RESOURCE_ATTRIBUTES: 'deployment.environment.name=staging',
    },
    environment: 'staging',
    version: 'local',
  },
])(
  'a production log line names the process, its $environment environment and the trace',
  async ({ variables, environment, version }) => {
    const lines: Array<string> = []

    const traceId = await Effect.gen(function* () {
      yield* Effect.logInfo('Probe')

      return (yield* Effect.currentSpan).traceId
    }).pipe(
      Effect.withSpan('Test.job'),
      Effect.provide(
        processTelemetryLayer('inzpro-worker', {
          NODE_ENV: 'production',
          LOG_LEVEL: 'Info',
          RELEASE_SHA: 'abc123',
        }).pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(variables)))),
      ),
      Effect.provideService(Console.Console, {
        ...globalThis.console,
        log: (line: string) => lines.push(line),
      }),
      Effect.runPromise,
    )

    expect(
      lines.map(line => Schema.decodeSync(Schema.fromJsonString(Schema.JsonObject))(line)),
    ).toEqual([
      expect.objectContaining({
        'service.name': 'inzpro-worker',
        'service.version': version,
        'deployment.environment.name': environment,
        traceId,
        message: 'Probe',
      }),
    ])
  },
)

test('an infrastructure failure exports a failed span and an error log without sensitive data', async () => {
  const failingProbe = HttpApiBuilder.group(ProbeApi, 'Probe', handlers =>
    handlers.handle('Read', () =>
      Effect.fail(
        new InfrastructureError({
          service: 'TestReader',
          cause: new Error('Could not read test data.'),
        }),
      ).pipe(
        Effect.withSpan('Test.read', {
          attributes: { 'user.id': 'user-1', 'user.email': 'person@example.com' },
        }),
      ),
    ),
  )

  const program = Effect.gen(function* () {
    const client = yield* HttpApiTest.groups(ProbeApi, ['Probe'])

    return yield* client.Probe.Read()
  }).pipe(
    Effect.scoped,
    Effect.withSpan('Test.handler', { attributes: { 'client.address': '203.0.113.7' } }),
    Effect.provide(
      Layer.mergeAll(
        failingProbe.pipe(Layer.provideMerge(InfrastructureBoundary.layer)),
        HttpServer.layerServices,
      ),
    ),
    Effect.exit,
  )

  const exit = await Effect.runPromise(
    Effect.provide(
      program,
      observabilityLayer({ serviceName: 'inzpro-api' }, []).pipe(
        Layer.provide(
          ConfigProvider.layer(
            ConfigProvider.fromUnknown({
              OTEL_EXPORTER_OTLP_ENDPOINT: endpoint,
              OTEL_TRACES_EXPORTER: 'otlp',
              OTEL_LOGS_EXPORTER: 'otlp',
              OTEL_RESOURCE_ATTRIBUTES: 'deployment.environment.name=test',
            }),
          ),
        ),
      ),
    ),
  )

  expect(exit._tag).toBe('Failure')

  const traces = exportedTo('/v1/traces')
  const logs = exportedTo('/v1/logs')

  expect(traces).toContain('"Test.read"')
  expect(traces).toContain('"Test.handler"')
  expect(traces).toContain('inzpro-api')
  expect(traces).toContain('deployment.environment.name')
  expect(traces).toContain('TestReader')
  expect(traces).toContain('user-1')
  expect(traces).not.toContain('person@example.com')
  expect(traces).not.toContain('203.0.113.7')

  expect(logs).toContain('Could not read test data.')
  expect(logs).toContain('error.type')
  expect(logs).toMatch(/"traceId":"[0-9a-f]{32}"/)
})

const runOneOff = <Value, Failure>(
  process: Effect.Effect<Value, Failure, never>,
  variables: Record<string, string>,
) => {
  const lines: Array<string> = []

  return process
    .pipe(
      asOneOffProcess('inzpro-api'),
      Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(variables))),
      Effect.provideService(Console.Console, {
        ...globalThis.console,
        log: (line: string) => lines.push(line),
      }),
      Effect.runPromiseExit,
    )
    .then(exit => ({ exit, lines }))
}

test.each<Record<string, string>>([
  {},
  { NODE_ENV: 'staging', LOG_LEVEL: 'loud', RELEASE_SHA: '', DATABASE_POOL_SIZE: 'many' },
  { NODE_ENV: 'production', OTEL_EXPORTER_OTLP_ENDPOINT: 'nowhere', OTEL_LOGS_EXPORTER: 'otlp' },
  { NODE_ENV: 'production', OTEL_RESOURCE_ATTRIBUTES: 'broken=%zz' },
])('a one-off process runs with these logging settings: %o', async variables => {
  const { exit } = await runOneOff(Effect.succeed('done'), variables)

  expect(exit).toEqual(Exit.succeed('done'))
})

const password = 'sentinel-password'

test.each<{
  failure: string
  process: Effect.Effect<unknown, Config.ConfigError | SqlError.SqlError | Migrator.MigrationError>
  reported: string
}>([
  {
    failure: 'an unreachable database',
    process: migrate.pipe(Effect.provide(databaseLayerFromConfig(1))),
    reported: 'SqlError',
  },
  {
    failure: 'a failed migration',
    process: Effect.fail(
      new Migrator.MigrationError({
        kind: 'Failed',
        message: 'Migration "0001_probe" failed',
        cause: new SqlError.SqlError({
          reason: new SqlError.UnknownError({ cause: new Error(password), message: password }),
        }),
      }),
    ),
    reported: '0001_probe',
  },
])('$failure is reported as one exported line without the password', async probe => {
  const reportedCause: unknown = expect.stringContaining(probe.reported)
  received.length = 0

  const { exit, lines } = await runOneOff(probe.process, {
    NODE_ENV: 'production',
    DATABASE_URL: `postgresql://app:${password}@127.0.0.1:1/app`,
    OTEL_EXPORTER_OTLP_ENDPOINT: endpoint,
    OTEL_LOGS_EXPORTER: 'otlp',
  })

  expect(Exit.isFailure(exit)).toBe(true)
  expect(
    lines.map(line => Schema.decodeSync(Schema.fromJsonString(Schema.JsonObject))(line)),
  ).toEqual([
    expect.objectContaining({
      level: 'ERROR',
      message: 'Process failed',
      cause: reportedCause,
    }),
  ])
  expect(lines.join('')).not.toContain(password)
  expect(exportedTo('/v1/logs')).toContain(probe.reported)
  expect(exportedTo('/v1/logs')).not.toContain(password)
})
