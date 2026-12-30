import { expect } from '@effect/vitest'
import type { BootstrapStaffPayload } from '@inzpro/api-contracts/modules/staff/requests'
import { adminRole } from '@inzpro/domain/common/role'
import { makeCookieJar } from '@inzpro/testing/cookie-jar'
import { Effect, Layer, Option, Redacted } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { HttpServer } from 'effect/http'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'
import { platformOrigin, signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as StaffMembers from '../testing/StaffMembers.js'

const token = 'bootstrap-token-for-tests-only-0123456789'
const bearer = `Bearer ${token}`

const uniqueAddress = SecureRandom.SecureRandom.pipe(
  Effect.flatMap(secureRandom => secureRandom.uuidV7()),
)

const bootstrap = Effect.fnUntraced(function* (
  email: string,
  authorization: string = bearer,
  address?: string,
) {
  const httpServer = yield* HttpServer.HttpServer
  const clientAddress = address ?? (yield* uniqueAddress)
  const { fetch } = makeCookieJar({ origin: platformOrigin, 'x-forwarded-for': clientAddress })
  const url = new URL('/api/v1/admin/bootstrap', HttpServer.formatAddress(httpServer.address))

  const response = yield* Effect.promise(() =>
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization },
      body: JSON.stringify({ email } satisfies typeof BootstrapStaffPayload.Encoded),
    }),
  )

  return { status: response.status, body: yield* Effect.promise<unknown>(() => response.json()) }
})

const sessionOf = (visitor: StaffMembers.Visitor) => visitor.client.Identity.GetCurrentSession()

integration('the staff bootstrap endpoint', shared => {
  shared.layer(Layer.empty)(it => {
    it.effect('does not exist while no token is configured', () =>
      Effect.gen(function* () {
        expect(yield* bootstrap('anna@example.com')).toMatchObject({ status: 404 })
      }),
    )
  })

  const withToken = { ADMIN_BOOTSTRAP_TOKEN: Option.some(Redacted.make(token)) }

  shared.layer(onOwnServer('bootstrap', StaffMembers.staffModule, withToken))(it => {
    it.effect.each(['', 'Bearer wrong-token', token])(
      'refuses the authorization "%s"',
      authorization =>
        Effect.gen(function* () {
          expect(yield* bootstrap('anna@example.com', authorization)).toMatchObject({
            status: 401,
            body: { type: 'staff_bootstrap_token_invalid' },
          })
        }),
    )

    it.effect('limits attempts from one client address', () =>
      Effect.gen(function* () {
        const address = yield* uniqueAddress
        const statuses: Array<number> = []

        for (const attempt of [1, 2, 3, 4, 5, 6]) {
          const { status } = yield* bootstrap(`${attempt}@example.com`, 'Bearer wrong', address)

          statuses.push(status)
        }

        expect(statuses).toEqual([401, 401, 401, 401, 401, 429])
      }),
    )

    it.effect('gives one admin and stays closed while that one is waiting for deletion', () =>
      Effect.gen(function* () {
        expect(yield* bootstrap('nobody@example.com')).toMatchObject({
          status: 404,
          body: { type: 'staff_account_not_found' },
        })

        const first = yield* signedInVisitor
        const second = yield* signedInVisitor

        expect(yield* bootstrap(first.email)).toEqual({
          status: 200,
          body: { userId: first.userId },
        })
        expect(yield* sessionOf(first)).toMatchObject({ role: adminRole })
        expect(yield* bootstrap(second.email)).toMatchObject({
          status: 409,
          body: { type: 'staff_bootstrap_closed' },
        })

        yield* first.client.AccountDeletion.DeleteAccount()

        expect(yield* bootstrap(second.email)).toMatchObject({
          status: 409,
          body: { type: 'staff_bootstrap_closed' },
        })
      }),
    )
  })
})
