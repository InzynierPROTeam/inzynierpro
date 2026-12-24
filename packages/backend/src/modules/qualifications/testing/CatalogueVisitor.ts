import { Api } from '@inzpro/api-contracts/api'
import { Effect } from 'effect'
import { FetchHttpClient } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { signedOutDevice } from '~backend/testing/TestVisitor.js'

export const anonymousClient = Effect.gen(function* () {
  const { baseUrl, jar } = yield* signedOutDevice

  return yield* HttpApiClient.make(Api, { baseUrl }).pipe(
    Effect.provide(FetchHttpClient.layer),
    Effect.provideService(FetchHttpClient.Fetch, jar.fetch),
  )
})
