import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

const unknownSession = ExamSessionId.make('90000000-0000-7000-8000-000000000999')

integration('RankingHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        })

        expect(
          yield* Effect.flip(client.Rankings.GetPeriodRanking({ params: { period: 'all_time' } })),
        ).toEqual(new Unauthenticated())
        expect(
          yield* Effect.flip(
            client.Rankings.GetExamSessionRanking({ params: { examSessionId: unknownSession } }),
          ),
        ).toEqual(new Unauthenticated())
      }),
    )
  })

  shared.effect(
    'answers an unknown session with an empty ranking and refuses an unknown period',
    () =>
      Effect.gen(function* () {
        const { client, jar, baseUrl } = yield* signedInVisitor

        expect(
          yield* client.Rankings.GetExamSessionRanking({
            params: { examSessionId: unknownSession },
          }),
        ).toEqual({ entries: [], viewer: null })

        const response = yield* Effect.promise(() =>
          jar.fetch(new URL('/api/v1/rankings/periods/this_year', baseUrl)),
        )

        expect(response.status).toBe(400)
      }),
  )
})
