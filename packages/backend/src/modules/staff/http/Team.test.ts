import { Api } from '@inzpro/api-contracts/api'
import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import type {
  AddTeamMemberPayload,
  ChangeTeamMemberAccessPayload,
  TeamAccess,
} from '@inzpro/api-contracts/modules/staff/requests'
import {
  AccessHistoryResponse,
  TeamMember,
  TeamResponse,
} from '@inzpro/api-contracts/modules/staff/responses'
import { WorkParams } from '@inzpro/api-contracts/modules/work-items/requests'
import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { staffOperations } from '@inzpro/domain/modules/staff/staff-activity'
import { Schema, String as Str } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { contentAssetsClient } from '~backend/testing/legacy/ContentAssets.js'
import { pngBytes } from '~backend/testing/legacy/ImageFixtures.js'
import {
  revokeFixtureStaffAccessBefore,
  setFixtureStaffAccess,
} from '~backend/testing/legacy/StaffFixtures.js'
import {
  documentOnTwoPaths,
  draftContent,
  writtenQuestionsClient,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const asStaff = { role: staffRole, permissions: [] } satisfies TeamAccess
const asManager = { role: staffRole, permissions: [teamManagePermission] } satisfies TeamAccess
const asAdmin = { role: adminRole } satisfies TeamAccess

const account = async (label = 'team', name = 'Jan Kowalski') => {
  const visitor = api.visitor()
  const email = `${label}-${SecureRandom.uuidV7Unsafe()}@example.com`

  await visitor.sendCode(email)
  await visitor.signIn(email, api.lastCodeFor(email), name)

  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  return { ...visitor, email: user.email, userId: user.id }
}

const manager = async () => {
  const member = await account('manager', 'Anna Nowak')

  await setFixtureStaffAccess(member.userId, asManager)

  return member
}

const admin = async () => {
  const member = await account('admin', 'Ewa Lis')

  await setFixtureStaffAccess(member.userId, { role: adminRole, permissions: [] })

  return member
}

const request = (visitor: TestVisitor, path: string, method = 'GET', body?: string) =>
  visitor.jar.fetch(new URL(`/api/v1/admin/${path}`, api.baseUrl), {
    method,
    headers: { 'content-type': 'application/json' },
    body: body ?? null,
  })

const add = (visitor: TestVisitor, payload: typeof AddTeamMemberPayload.Encoded) =>
  request(visitor, 'team', 'POST', JSON.stringify(payload))

const change = (
  visitor: TestVisitor,
  userId: string,
  payload: typeof ChangeTeamMemberAccessPayload.Encoded,
) => request(visitor, `team/${userId}/access`, 'PUT', JSON.stringify(payload))

const remove = (visitor: TestVisitor, userId: string) =>
  request(visitor, `team/${userId}`, 'DELETE')

const readMember = async (response: Response) => {
  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(TeamMember)(await response.json())
}

const expectRefusal = async (response: Response, status: number, type: string) => {
  expect(response.status, await response.clone().text()).toBe(status)
  expect(await response.json()).toMatchObject({ type })
}

const team = async (visitor: TestVisitor, query: Record<string, string>) => {
  const response = await request(visitor, `team?${new URLSearchParams(query).toString()}`)

  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(Schema.toCodecJson(TeamResponse))(await response.json())
}

const history = async (visitor: TestVisitor, userId: string) => {
  const response = await request(visitor, `team/${userId}/access-history?limit=50`)

  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(Schema.toCodecJson(AccessHistoryResponse))(await response.json())
}

describe('team access', () => {
  test.each([
    ['a user', noTeamAccess],
    ['staff without the permission', asStaff],
  ])('every team operation refuses %s', async (_, access) => {
    const outsider = await account()
    const other = await account()

    await setFixtureStaffAccess(outsider.userId, access)
    await setFixtureStaffAccess(other.userId, asStaff)

    for (const response of [
      await request(outsider, 'activity'),
      await request(outsider, 'team'),
      await request(outsider, `team/${other.userId}`),
      await request(outsider, `team/${other.userId}/access-history`),
      await add(outsider, { email: other.email, access: asManager }),
      await change(outsider, other.userId, { access: asManager }),
      await remove(outsider, other.userId),
    ]) {
      await expectRefusal(response, 403, 'staff_permission_required')
    }

    expect(await readMember(await request(await manager(), `team/${other.userId}`))).toMatchObject({
      role: 'staff',
      permissions: [],
    })
  })

  test('only an admin gives, changes or takes the admin role', async () => {
    const lead = await manager()
    const boss = await admin()
    const person = await account()
    const newcomer = await account()

    await readMember(await add(lead, { email: person.email, access: asStaff }))

    for (const response of [
      await add(lead, { email: newcomer.email, access: asAdmin }),
      await change(lead, person.userId, { access: asAdmin }),
      await change(lead, lead.userId, { access: asAdmin }),
      await change(lead, boss.userId, { access: asStaff }),
      await remove(lead, boss.userId),
    ]) {
      await expectRefusal(response, 403, 'admin_role_required')
    }

    expect(await readMember(await change(boss, person.userId, { access: asAdmin }))).toMatchObject({
      role: 'admin',
      permissions: [],
    })
    expect(
      await readMember(await change(await admin(), person.userId, { access: asManager })),
    ).toMatchObject({ role: 'staff', permissions: ['team:manage'] })
  })

  test.each([
    ['adding', (lead: TestVisitor, email: string) => add(lead, { email, access: asStaff })],
    [
      'changing',
      (lead: TestVisitor, _email: string, userId: string) =>
        change(lead, userId, { access: asManager }),
    ],
    ['removing', (lead: TestVisitor, _email: string, userId: string) => remove(lead, userId)],
  ])('%s is refused when access is revoked while the request waits', async (kind, send) => {
    const lead = await manager()
    const person = await account()

    if (kind !== 'adding') {
      await setFixtureStaffAccess(person.userId, asStaff)
    }

    const response = await revokeFixtureStaffAccessBefore(lead.userId, () =>
      send(lead, person.email, person.userId),
    )

    await expectRefusal(response, 403, 'staff_permission_required')

    const after = await request(await manager(), `team/${person.userId}`)

    expect(after.status).toBe(kind === 'adding' ? 404 : 200)
  })
})

describe('team members', () => {
  test('a manager adds an account by its e-mail address', async () => {
    const lead = await manager()
    const person = await account('new', 'Piotr Zieliński')

    const added = await readMember(await add(lead, { email: person.email, access: asManager }))

    expect(added).toEqual({
      userId: person.userId,
      name: 'Piotr Zieliński',
      email: person.email,
      image: null,
      role: 'staff',
      permissions: ['team:manage'],
    })
    expect(await (await person.session()).json()).toMatchObject({ role: 'staff' })

    await expectRefusal(
      await add(lead, { email: person.email, access: asStaff }),
      409,
      'team_member_exists',
    )
  })

  test('adding an e-mail no account uses asks for a first sign-in', async () => {
    await expectRefusal(
      await add(await manager(), {
        email: `missing-${SecureRandom.uuidV7Unsafe()}@example.com`,
        access: asStaff,
      }),
      404,
      'staff_account_not_found',
    )
  })

  test('changes of role and permissions are recorded with who made them', async () => {
    const lead = await manager()
    const person = await account()

    await readMember(await add(lead, { email: person.email, access: asManager }))
    await readMember(await change(lead, person.userId, { access: asStaff }))
    expect((await remove(lead, person.userId)).status).toBe(204)
    expect(await (await person.session()).json()).toMatchObject({ role: 'user' })
    expect(await readMember(await request(lead, `team/${person.userId}`))).toMatchObject({
      role: 'user',
      permissions: [],
    })

    const { data, meta } = await history(lead, person.userId)

    expect(meta.total).toBe(4)
    expect(data.map(({ item, change: kind }) => `${kind} ${item}`)).toEqual(
      expect.arrayContaining([
        'added staff',
        'added team:manage',
        'removed team:manage',
        'removed staff',
      ]),
    )
    expect(data[0]).toMatchObject({ change: 'removed', item: 'staff' })

    for (const entry of data) {
      expect(entry.actor).toEqual({
        kind: 'account',
        userId: lead.userId,
        name: 'Anna Nowak',
        email: lead.email,
      })
    }
  })

  test('an actor who deleted their account is shown as a deleted person', async () => {
    const lead = await manager()
    const reviewer = await manager()
    const person = await account()

    await readMember(await add(lead, { email: person.email, access: asStaff }))

    const deletion = await lead.jar.fetch(
      new URL('/api/v1/account-deletion/account', api.baseUrl),
      {
        method: 'DELETE',
      },
    )

    expect(deletion.ok, await deletion.clone().text()).toBe(true)
    const filtered = await request(reviewer, `activity?actorId=${lead.userId}`)
    expect(await filtered.json()).toMatchObject({ data: [], meta: { total: 0 } })
    expect((await history(reviewer, person.userId)).data[0]?.actor).toEqual({ kind: 'deleted' })
    expect((await request(reviewer, `team/${lead.userId}`)).status).toBe(404)
  })

  test('a removed person cannot be changed or removed again, only added', async () => {
    const lead = await manager()
    const person = await account()

    await readMember(await add(lead, { email: person.email, access: asStaff }))
    expect((await remove(lead, person.userId)).status).toBe(204)

    for (const response of [
      await change(lead, person.userId, { access: asStaff }),
      await remove(lead, person.userId),
    ]) {
      await expectRefusal(response, 404, 'team_member_not_found')
    }

    expect((await history(lead, person.userId)).meta.total).toBe(2)
    expect(
      await readMember(await add(lead, { email: person.email, access: asStaff })),
    ).toMatchObject({ role: 'staff' })
  })

  test('an account that was never in the team is not a team member', async () => {
    const lead = await manager()
    const learner = await account()

    for (const response of [
      await request(lead, `team/${learner.userId}`),
      await request(lead, `team/${learner.userId}/access-history`),
      await change(lead, learner.userId, { access: asStaff }),
      await remove(lead, learner.userId),
    ]) {
      await expectRefusal(response, 404, 'team_member_not_found')
    }
  })
})

describe('team list', () => {
  test('searches by name or e-mail, sorts and pages', async () => {
    const lead = await manager()
    const boss = await admin()
    const tag = SecureRandom.uuidV7Unsafe().slice(-8)
    const adam = await account(`b-${tag}`, `Adam ${tag}`)
    const beata = await account(`c-${tag}`, `Beata ${tag}`)
    const celina = await account(`a-${tag}`, `Celina ${tag}`)

    await readMember(await add(lead, { email: adam.email, access: asStaff }))
    await readMember(await add(lead, { email: beata.email, access: asManager }))
    await readMember(await add(boss, { email: celina.email, access: asAdmin }))

    const byName = await team(lead, { search: tag, limit: '2' })

    expect(byName.data.map(({ userId }) => userId)).toEqual([adam.userId, beata.userId])
    expect(byName.meta).toMatchObject({ total: 3, page: 1, limit: 2, offset: 0 })

    const secondPage = await team(lead, { search: tag.toUpperCase(), limit: '2', page: '2' })

    expect(secondPage.data.map(({ userId }) => userId)).toEqual([celina.userId])

    const pastTheEnd = await team(lead, { search: tag, limit: '2', page: '9' })

    expect(pastTheEnd).toMatchObject({ data: [], meta: { total: 3, page: 9, offset: 16 } })

    const byEmail = await team(lead, { search: tag, sortBy: 'email', sortDirection: 'desc' })

    expect(byEmail.data.map(({ userId }) => userId)).toEqual([
      beata.userId,
      adam.userId,
      celina.userId,
    ])

    expect((await team(lead, { search: `c-${tag}` })).data.map(({ userId }) => userId)).toEqual([
      beata.userId,
    ])
    expect((await team(lead, { search: `${tag}%` })).meta.total).toBe(0)
  })

  test('pages people with the same name without repeating or skipping anyone', async () => {
    const lead = await manager()
    const tag = SecureRandom.uuidV7Unsafe().slice(-8)
    const ids: Array<string> = []

    for (let index = 0; index < 3; index++) {
      const person = await account(`twin-${tag}`, `Jan ${tag}`)

      await readMember(await add(lead, { email: person.email, access: asStaff }))
      ids.push(person.userId)
    }

    const pages = async (sortDirection: string) => {
      const found: Array<string> = []

      for (const page of ['1', '2', '3']) {
        const { data } = await team(lead, { search: tag, limit: '1', page, sortDirection })

        found.push(...data.map(({ userId }) => userId))
      }

      return found
    }

    const ordered = [...ids].sort()

    expect(await pages('asc')).toEqual(ordered)
    expect(await pages('desc')).toEqual(ordered.toReversed())
  })

  test('refuses a page number too large to turn into an offset', async () => {
    const response = await request(await manager(), `team?page=${Number.MAX_SAFE_INTEGER}`)

    expect(response.status).toBe(400)
  })

  test.each(['image', 'id; DROP TABLE users', ''])(
    'refuses to sort by the column "%s", which it does not offer',
    async sortBy => {
      await expectRefusal(
        await request(await manager(), `team?${new URLSearchParams({ sortBy }).toString()}`),
        400,
        'invalid_request',
      )
    },
  )
})

test('team management records one activity per successful operation, without access details', async () => {
  const lead = await manager()
  const member = await account()
  await readMember(await add(lead, { email: member.email, access: asManager }))
  expect((await add(lead, { email: member.email, access: asStaff })).status).toBe(409)
  const response = await request(lead, `activity?actorId=${lead.userId}`)
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    data: [
      {
        id: expect.any(String),
        operation: 'add_team_member',
        actor: { kind: 'account', userId: lead.userId, name: 'Anna Nowak', email: lead.email },
        targetId: member.userId,
        occurredAt: expect.any(String),
      },
    ],
    meta: expect.objectContaining({ total: 1 }),
  })
  const other = await account()
  await readMember(await add(lead, { email: other.email, access: asStaff }))
  const second = await request(lead, `activity?actorId=${lead.userId}&limit=1&page=2`)
  expect(await second.json()).toMatchObject({
    data: [{ targetId: member.userId }],
    meta: { total: 2, page: 2 },
  })

  const deletion = await member.jar.fetch(
    new URL('/api/v1/account-deletion/account', api.baseUrl),
    { method: 'DELETE' },
  )

  expect(deletion.status).toBe(204)
  const after = await request(lead, `activity?actorId=${lead.userId}&limit=1&page=2`)
  expect(await after.json()).toMatchObject({ data: [{ targetId: null }] })
})

test('every mutating admin endpoint declares an activity operation', () => {
  const mutations = Object.values(Api.groups).flatMap(group =>
    Object.entries(group.endpoints)
      .filter(
        ([, endpoint]) => endpoint.path.startsWith('/api/v1/admin/') && endpoint.method !== 'GET',
      )
      .map(([name]) => Str.pascalToSnake(name)),
  )

  expect([...staffOperations].sort()).toEqual(mutations.sort())
})

test('the activity log combines team, work and question changes in reverse order', async () => {
  const boss = await admin()
  const member = await account()
  await readMember(await add(boss, { email: member.email, access: asStaff }))
  await readMember(await change(boss, member.userId, { access: asManager }))
  expect((await remove(boss, member.userId)).status).toBe(204)
  const client = writtenQuestionsClient(api)
  const draft = await client.created(boss, { ...(await documentOnTwoPaths()), ...draftContent() })
  expect((await client.setPaths(boss, draft.questionId, [])).status).toBe(204)

  const created = await request(
    boss,
    'work-items',
    'POST',
    JSON.stringify({
      title: 'Review question',
      description: '',
      priority: 'high',
      targets: [],
    }),
  )

  expect(created.status, await created.clone().text()).toBe(200)
  const { id } = Schema.decodeUnknownSync(WorkParams)(await created.json())

  const note = await request(
    boss,
    `work-items/${id}/notes`,
    'POST',
    JSON.stringify({ note: 'Private note' }),
  )

  expect(note.status).toBe(200)
  const response = await request(boss, `activity?actorId=${boss.userId}`)
  expect(await response.json()).toMatchObject({
    data: [
      { operation: 'note_work', targetId: id },
      { operation: 'create_task', targetId: id },
      { operation: 'set_written_question_paths', targetId: draft.questionId },
      { operation: 'create_written_question', targetId: draft.questionId },
      { operation: 'remove_team_member', targetId: member.userId },
      { operation: 'change_team_member_access', targetId: member.userId },
      { operation: 'add_team_member', targetId: member.userId },
    ],
  })
})

test('each successful upload and confirmation is logged without signed URLs', async () => {
  const boss = await admin()
  const assets = contentAssetsClient(api)
  const { assetId } = await assets.upload(boss, 'image/png', pngBytes(24, 24))
  expect((await assets.confirm(boss, assetId)).status).toBe(200)
  expect((await assets.confirm(boss, assetId)).status).toBe(200)
  const response = await request(boss, `activity?actorId=${boss.userId}`)
  const body = await response.text()
  expect(body).not.toContain('http')
  expect(JSON.parse(body)).toMatchObject({
    data: [
      { operation: 'confirm_content_upload', targetId: assetId },
      { operation: 'confirm_content_upload', targetId: assetId },
      { operation: 'request_content_upload', targetId: assetId },
    ],
  })
})
