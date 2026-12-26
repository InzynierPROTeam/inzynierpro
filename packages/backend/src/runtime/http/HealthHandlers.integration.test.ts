import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { integration } from '~backend/testing/SharedApi.js'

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
})
