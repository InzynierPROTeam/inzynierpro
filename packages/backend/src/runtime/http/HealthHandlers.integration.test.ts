import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { layer as redisLayer } from '@inzpro/redis'
import { Effect, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { FetchHttpClient, HttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { WorkerReleases } from '~backend/runtime/worker/WorkerReleases.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as TestApi from '~backend/testing/TestApi.js'
import { patientRedisCommands, TestRedis } from '~backend/testing/TestRedis.js'

const releaseReports = Layer.unwrap(
  Effect.map(TestRedis, ({ url }) => WorkerReleases.layer.pipe(Layer.provide(redisLayer({ url })))),
).pipe(Layer.provide(patientRedisCommands))

integration('HealthHandlers', it => {
  it.effect('answers ok to anyone, signed in or not', () =>
    Effect.gen(function* () {
      const httpServer = yield* HttpServer.HttpServer

      const client = yield* HttpApiClient.make(Api, {
        baseUrl: HttpServer.formatAddress(httpServer.address),
      }).pipe(Effect.provide(FetchHttpClient.layer))

      expect(yield* client.HealthCheck.CheckHealth()).toEqual({ status: 'ok' })
    }),
  )

  it.effect('tells whether a worker of its own release has reported', () =>
    Effect.gen(function* () {
      const secureRandom = yield* SecureRandom.SecureRandom
      const release = yield* secureRandom.uuidV7()
      const otherRelease = yield* secureRandom.uuidV7()

      yield* Effect.gen(function* () {
        const workerReleases = yield* WorkerReleases
        const httpClient = yield* HttpClient.HttpClient
        const workerHealth = httpClient.get('/api/v1/health-check/worker')

        yield* workerReleases.report(otherRelease)

        const missing = yield* workerHealth

        expect(yield* missing.json).toEqual({ status: 'unavailable' })
        expect(missing.headers).toMatchObject({
          'x-release-sha': release,
          'cache-control': 'no-store',
        })

        yield* workerReleases.report(release)

        expect(yield* (yield* workerHealth).json).toEqual({ status: 'ok' })
      }).pipe(
        Effect.provide(releaseReports),
        Effect.provide(Layer.fresh(TestApi.configured({ RELEASE_SHA: release })), {
          local: true,
        }),
      )
    }),
  )
})
