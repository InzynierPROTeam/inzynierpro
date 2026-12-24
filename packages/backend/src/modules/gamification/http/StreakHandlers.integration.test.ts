import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { integration } from '~backend/testing/SharedApi.js'

integration('StreakHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        })

        expect(yield* Effect.flip(client.Streak.GetStreak())).toEqual(new Unauthenticated())
      }),
    )
  })
})
