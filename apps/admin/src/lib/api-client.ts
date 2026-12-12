import { makeApiHttpClient } from '@inzpro/api-client/lib/http-client'
import { Effect } from 'effect'
import { FetchHttpClient, HttpClient } from 'effect/http'
import { env } from '~admin/lib/env'

export const apiHttpClient = Effect.runSync(
  makeApiHttpClient({ baseUrl: env.VITE_API_URL }).pipe(
    Effect.map(
      HttpClient.transform(effect =>
        Effect.provideService(effect, FetchHttpClient.RequestInit, { credentials: 'include' }),
      ),
    ),
    Effect.provide(FetchHttpClient.layer),
  ),
)
