import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { Duration, Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { setStaffAccess, staffModule } from '~backend/testing/StaffVisitors.js'
import { platformOrigin, signedInVisitor, signedOutDevice } from '~backend/testing/TestVisitor.js'

import { accountStatements } from '../testing/AccountStatements.js'
import {
  cachedSecondsLeft,
  makeSessionDueForRenewal,
  renewalWindow,
} from '../testing/CachedSessions.js'
import { request, signInAgain } from '../testing/Devices.js'

integration('the identity endpoints', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('answer a guest with no session, never cached', () =>
      Effect.gen(function* () {
        const response = yield* request(yield* signedOutDevice, 'identity/session')

        expect(response.status).toBe(200)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
        expect(yield* Effect.promise(() => response.json())).toBeNull()
      }),
    )

    it.effect('show the signed-in account with its team access as it is now', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor
        const before = yield* visitor.client.Identity.GetCurrentSession()

        yield* setStaffAccess(visitor.userId, {
          role: staffRole,
          permissions: [teamManagePermission],
        })

        expect(before).toMatchObject({
          user: { id: visitor.userId, email: visitor.email },
          ...noTeamAccess,
        })
        expect(yield* visitor.client.Identity.GetCurrentSession()).toMatchObject({
          sessionId: before?.sessionId,
          role: staffRole,
          permissions: [teamManagePermission],
        })
      }),
    )

    it.effect('list the login sessions of the caller with the tokens that revoke them', () =>
      Effect.gen(function* () {
        const owner = yield* signedInVisitor

        yield* signedInVisitor
        yield* signInAgain(owner.email, 'Second device')

        const first = yield* owner.client.Identity.GetLoginSessions({
          query: { limit: PageLimit.make(1) },
        })

        const second = yield* owner.client.Identity.GetLoginSessions({
          query: { limit: PageLimit.make(1), cursor: first.meta.nextCursor },
        })

        const current = yield* owner.client.Identity.GetCurrentSession()

        expect(first.data).toMatchObject([{ userAgent: 'Second device' }])
        expect(second.data).toMatchObject([{ id: current?.sessionId }])
        expect(second.data[0]?.token).not.toBe(first.data[0]?.token)
        expect(second.meta.hasMore).toBe(false)
      }),
    )

    it.effect('answer a signed-in caller privately, never cached', () =>
      Effect.gen(function* () {
        const response = yield* request(yield* signedInVisitor, 'identity/sessions')

        expect(response.status).toBe(200)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
      }),
    )

    it.effect('refuse a cursor they did not issue', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor
        const response = yield* request(visitor, 'identity/sessions?cursor=nonsense')

        expect(response.status).toBe(400)
      }),
    )

    it.effect('renew a session that is due', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor
        const token = yield* makeSessionDueForRenewal(visitor.userId)
        const response = yield* request(visitor, 'identity/sessions')

        expect(response.status).toBe(200)
        expect(yield* cachedSecondsLeft(token)).toBeGreaterThan(Duration.toSeconds(renewalWindow))
      }),
    )

    it.effect.each([
      { path: 'identity/sessions', status: 401 },
      { path: 'identity/session', status: 200 },
      { path: 'auth/get-session', status: 401 },
    ])('renew a session only from its record, answering $path', ({ path, status }) =>
      Effect.gen(function* () {
        const statements = yield* accountStatements
        const visitor = yield* signedInVisitor
        const token = yield* makeSessionDueForRenewal(visitor.userId)

        yield* statements.removeSessionRecords(visitor.userId)

        const response = yield* request(visitor, path)

        expect(response.status).toBe(status)
        expect(yield* cachedSecondsLeft(token)).toBe(-2)
      }),
    )

    it.effect('show login sessions to nobody who is signed out', () =>
      Effect.gen(function* () {
        const response = yield* request(yield* signedOutDevice, 'identity/sessions')

        expect(response.status).toBe(401)
        expect(yield* Effect.promise(() => response.json())).toMatchObject({
          type: 'unauthenticated',
        })
      }),
    )

    it.effect('allow the platform to read the session with its trace headers', () =>
      Effect.gen(function* () {
        const response = yield* request(yield* signedOutDevice, 'identity/session', {
          method: 'OPTIONS',
          headers: {
            'access-control-request-method': 'GET',
            'access-control-request-headers': 'b3,traceparent',
          },
        })

        expect(response.headers.get('access-control-allow-origin')).toBe(platformOrigin)
        expect(response.headers.get('access-control-allow-credentials')).toBe('true')
        expect(response.headers.get('access-control-allow-headers')?.split(',')).toEqual(
          expect.arrayContaining(['traceparent', 'b3']),
        )
      }),
    )
  })
})
