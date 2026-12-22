import type { BootstrapStaffPayload } from '@inzpro/api-contracts/modules/staff/requests'
import { adminRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, uniqueAddress } from '~backend/testing/legacy/ApiServer.js'
import { loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import { setFixtureStaffAccess } from '~backend/testing/legacy/StaffFixtures.js'

const token = 'bootstrap-token-for-tests-only-0123456789'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi({ adminBootstrapToken: token })

  const admin = await loginForPreparation(api)

  await setFixtureStaffAccess(Schema.decodeSync(UserId)(admin.userId), {
    role: adminRole,
    permissions: [],
  })
})

afterAll(() => api.close())

const bootstrap = (email: string, authorization = `Bearer ${token}`, address = uniqueAddress()) => {
  const headers = new Headers({ 'content-type': 'application/json' })

  if (authorization !== '') {
    headers.set('authorization', authorization)
  }

  return api
    .visitor({ 'x-forwarded-for': address })
    .jar.fetch(new URL('/api/v1/admin/bootstrap', api.baseUrl), {
      method: 'POST',
      headers,
      body: JSON.stringify({ email } satisfies typeof BootstrapStaffPayload.Encoded),
    })
}

const signedUp = async () => {
  const visitor = api.visitor()
  const email = `bootstrap-${SecureRandom.uuidV7Unsafe()}@example.com`

  await visitor.sendCode(email)
  await visitor.signIn(email, api.lastCodeFor(email))

  return { ...visitor, email }
}

describe('admin bootstrap', () => {
  test.each(['', 'Bearer wrong-token', token])(
    'refuses a request whose authorization is "%s"',
    async authorization => {
      const { email } = await signedUp()

      const response = await bootstrap(email, authorization)

      expect(response.status).toBe(401)
      expect(await response.json()).toMatchObject({ type: 'staff_bootstrap_token_invalid' })
    },
  )

  test('stays closed once an admin exists', async () => {
    const person = await signedUp()

    const response = await bootstrap(person.email)

    expect(response.status, await response.clone().text()).toBe(409)
    expect(await response.json()).toMatchObject({ type: 'staff_bootstrap_closed' })
    expect(await (await person.session()).json()).toMatchObject({ role: 'user' })
  })

  test('limits attempts from one client address', async () => {
    const address = uniqueAddress()
    const statuses: Array<number> = []

    for (let count = 0; count < 6; count++) {
      statuses.push((await bootstrap('nobody@example.com', 'Bearer wrong-token', address)).status)
    }

    expect(statuses).toEqual([401, 401, 401, 401, 401, 429])
  })
})
