import { withHttpServer } from '@inzpro/testing/http'
import { Duration, Effect, Ref } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { identityKeys } from '~queries/modules/identity/keys.js'
import { currentSessionQueryOptions } from '~queries/modules/identity/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const sessionPath = '/api/v1/identity/session'

const user = {
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
  email: 'kandydat@example.com',
  name: '',
  image: null,
}

test('the current session is cached under the identity module key', () =>
  withHttpServer(
    [HttpRouter.route('GET', sessionPath, HttpServerResponse.jsonUnsafe({ user }))],
    ({ httpClient }) =>
      withQueryClient(async queryClient => {
        const options = currentSessionQueryOptions(httpClient)

        expect(options.queryKey).toEqual(['identity', 'session', 'getCurrentSession', {}])
        expect(await queryClient.query(options)).toEqual({ user })

        await queryClient.invalidateQueries({ queryKey: identityKeys.all })

        expect(queryClient.getQueryState(options.queryKey)?.isInvalidated).toBe(true)
      }),
  ))

test('a guest session is reused until sign-in removes it from the cache', () => {
  const requests = Ref.makeUnsafe(0)

  return withHttpServer(
    [
      HttpRouter.route(
        'GET',
        sessionPath,
        Ref.getAndUpdate(requests, count => count + 1).pipe(
          Effect.map(count => HttpServerResponse.jsonUnsafe(count === 0 ? null : { user })),
        ),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async queryClient => {
        queryClient.setDefaultOptions({
          queries: { staleTime: Duration.toMillis(Duration.minutes(5)) },
        })

        expect(await queryClient.query(currentSessionQueryOptions(httpClient))).toBeNull()
        expect(await queryClient.query(currentSessionQueryOptions(httpClient))).toBeNull()
        expect(Ref.getUnsafe(requests)).toBe(1)

        queryClient.removeQueries({ queryKey: identityKeys.all })

        expect(await queryClient.query(currentSessionQueryOptions(httpClient))).toEqual({ user })
        expect(Ref.getUnsafe(requests)).toBe(2)
      }),
  )
})
