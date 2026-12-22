import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import { setFixtureStaffAccess } from '~backend/testing/legacy/StaffFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const currentSession = async (visitor: TestVisitor) =>
  Schema.decodeUnknownSync(Schema.NullOr(CurrentSessionResponse))(
    await (await visitor.session()).json(),
  )

const account = async () => {
  const visitor = await loginForPreparation(api)

  return { ...visitor, userId: Schema.decodeSync(UserId)(visitor.userId) }
}

describe('staff access', () => {
  test('a signed-out visitor has no session', async () => {
    expect(await currentSession(api.visitor())).toBeNull()
  })

  test('a user has a session without staff access', async () => {
    expect(await currentSession(await account())).toMatchObject(noTeamAccess)
  })

  test('a staff member reads their role and permissions', async () => {
    const member = await account()

    await setFixtureStaffAccess(member.userId, {
      role: staffRole,
      permissions: [teamManagePermission],
    })

    const response = await member.session()

    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await currentSession(member)).toMatchObject({
      user: { id: member.userId },
      role: 'staff',
      permissions: ['team:manage'],
    })
  })

  test('removing the role removes access on the next request', async () => {
    const member = await account()

    await setFixtureStaffAccess(member.userId, { role: staffRole, permissions: [] })
    expect(await currentSession(member)).toMatchObject({ role: 'staff' })

    await setFixtureStaffAccess(member.userId, noTeamAccess)

    expect(await currentSession(member)).toMatchObject(noTeamAccess)
  })

  test('the bootstrap endpoint does not exist while no token is configured', async () => {
    const response = await api
      .visitor()
      .jar.fetch(new URL('/api/v1/admin/bootstrap', api.baseUrl), {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer anything' },
        body: JSON.stringify({ email: 'anna@example.com' }),
      })

    expect(response.status).toBe(404)
  })
})
