import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { Duration, Effect, Ref } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { identityKeys } from '~queries/modules/identity/keys.js'
import {
  currentSessionQueryOptions,
  loginSessionsInfiniteQueryOptions,
} from '~queries/modules/identity/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const sessionPath = '/api/v1/identity/session'

const user = {
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
  email: 'kandydat@example.com',
  name: '',
  image: null,
}

const currentSession = {
  sessionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70',
  user,
  role: 'user',
  permissions: [],
}

test('the current session is cached under the identity module key', () =>
  withHttpServer(
    [HttpRouter.route('GET', sessionPath, HttpServerResponse.jsonUnsafe(currentSession))],
    ({ httpClient }) =>
      withQueryClient(async queryClient => {
        const options = currentSessionQueryOptions(httpClient)

        expect(options.queryKey).toEqual(['identity', 'session', 'getCurrentSession', {}])
        expect(await queryClient.query(options)).toEqual(currentSession)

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
          Effect.map(count => HttpServerResponse.jsonUnsafe(count === 0 ? null : currentSession)),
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

        expect(await queryClient.query(currentSessionQueryOptions(httpClient))).toEqual(
          currentSession,
        )
        expect(Ref.getUnsafe(requests)).toBe(2)
      }),
  )
})

test('login devices follow the returned cursor and invalidate only for their account', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/identity/sessions',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const first = new URL(request.url, 'http://localhost').searchParams.get('cursor') === null

          return HttpServerResponse.jsonUnsafe({
            data: [
              {
                id: first
                  ? '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70'
                  : '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f',
                token: first ? 'first-device-token' : 'second-device-token',
                userAgent: null,
                createdAt: '2026-12-01T10:00:00.000Z',
                expiresAt: '2026-12-08T10:00:00.000Z',
              },
            ],
            meta: first ? { hasMore: true, nextCursor: 'next' } : { hasMore: false },
          })
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async queryClient => {
        const accountId = UserId.make(user.id)
        const otherAccountId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')
        const options = loginSessionsInfiniteQueryOptions(httpClient, accountId, { query: {} })

        const otherOptions = loginSessionsInfiniteQueryOptions(httpClient, otherAccountId, {
          query: {},
        })

        const result = await queryClient.infiniteQuery({ ...options, pages: 2 })

        expect(result.pages.flatMap(page => page.data.map(session => session.id))).toEqual([
          '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70',
          '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f',
        ])
        await queryClient.infiniteQuery(otherOptions)
        await queryClient.invalidateQueries({ queryKey: identityKeys.loginSessions(accountId) })

        expect(queryClient.getQueryState(options.queryKey)?.isInvalidated).toBe(true)
        expect(queryClient.getQueryState(otherOptions.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
