import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor } from '@inzpro/domain/common/pagination'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

integration('LearningXpHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        })

        expect(yield* Effect.flip(client.LearningXp.GetLearningXp())).toEqual(new Unauthenticated())
        expect(yield* Effect.flip(client.LearningXp.GetXpHistory({ query: {} }))).toEqual(
          new Unauthenticated(),
        )
      }),
    )
  })

  shared.effect('refuses a cursor it did not give out', () =>
    Effect.gen(function* () {
      const { client } = yield* signedInVisitor
      const unknown = Buffer.from('unknown').toString('base64url')

      expect(
        yield* Effect.flip(
          client.LearningXp.GetXpHistory({ query: { cursor: Cursor.make(unknown) } }),
        ),
      ).toEqual(new InvalidRequest({ message: 'Invalid pagination cursor.' }))
    }),
  )
})
