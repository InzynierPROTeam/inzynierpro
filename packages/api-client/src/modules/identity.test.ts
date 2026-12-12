import { CursorPagination } from '@inzpro/api-contracts/utils/pagination'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import { getCurrentSession, getLoginSessions } from '~api-client/modules/identity.js'

const sessionPath = '/api/v1/identity/session'

const user = {
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
  email: 'kandydat@example.com',
  name: '',
  image: 'https://example.com/avatar.png',
}

const currentSession = {
  sessionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70',
  user,
  role: 'user',
  permissions: [],
}

test('the current session is decoded from the shared contract', () =>
  withHttpServer(
    [HttpRouter.route('GET', sessionPath, HttpServerResponse.jsonUnsafe(currentSession))],
    async ({ httpClient }) => {
      expect(await runApi(getCurrentSession(), httpClient)).toEqual(currentSession)
    },
  ))

test('a missing session decodes as null', () =>
  withHttpServer(
    [HttpRouter.route('GET', sessionPath, HttpServerResponse.jsonUnsafe(null))],
    async ({ httpClient }) => {
      expect(await runApi(getCurrentSession(), httpClient)).toBeNull()
    },
  ))

test('a server failure is not treated as an absent public session', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        sessionPath,
        HttpServerResponse.jsonUnsafe({ error: 'unavailable' }, { status: 500 }),
      ),
    ],
    async ({ httpClient }) => {
      await expect(runApi(getCurrentSession(), httpClient)).rejects.toBeDefined()
    },
  ))

const session = {
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
  token: 'test-device-token',
  userAgent: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  expiresAt: '2026-12-08T10:00:00.000Z',
}

test('reads a page of login devices with their revocation tokens', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/identity/sessions',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest

          expect(new URL(request.url, 'http://localhost').searchParams.get('cursor')).toBe('next')

          return HttpServerResponse.jsonUnsafe({ data: [session], meta: { hasMore: false } })
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        await runApi(
          getLoginSessions({ query: Schema.decodeSync(CursorPagination)({ cursor: 'next' }) }),
          httpClient,
        ),
      ).toEqual({
        data: [session],
        meta: { hasMore: false },
      })
    },
  ))
