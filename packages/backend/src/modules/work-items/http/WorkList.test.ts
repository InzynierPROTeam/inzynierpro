import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { AppReportSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { WorkPage } from '@inzpro/api-contracts/modules/work-items/responses'
import { staffRole } from '@inzpro/domain/common/role'
import { Schema } from 'effect'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import { loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import { setFixtureStaffAccess } from '~backend/testing/legacy/StaffFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const handlerWithReport = async () => {
  const visitor = await loginForPreparation(api)

  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  await setFixtureStaffAccess(user.id, { role: staffRole, permissions: ['work_items:handle'] })

  const post = (path: string, payload: Record<string, Schema.Json>) =>
    visitor.jar.fetch(new URL(`/api/v1/${path}`, api.baseUrl), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })

  const submitted = await post('submissions/app-reports', {
    category: 'bug',
    text: 'Test-only report',
    pageUrl: 'https://app.inzynierpro.pl/',
    clientVersion: 'web-test',
  })

  expect(submitted.status, await submitted.clone().text()).toBe(200)

  const report = Schema.decodeUnknownSync(Schema.toCodecJson(AppReportSubmission))(
    await submitted.json(),
  )

  const list = async (query: Record<string, string>) => {
    const search = new URLSearchParams({ sourceId: report.id, ...query }).toString()

    const response = await visitor.jar.fetch(
      new URL(`/api/v1/admin/work-items?${search}`, api.baseUrl),
    )

    expect(response.status, await response.clone().text()).toBe(200)

    return Schema.decodeUnknownSync(Schema.toCodecJson(WorkPage))(await response.json()).data
  }

  const [item] = await list({})

  const change = async (action: string, payload: Record<string, Schema.Json>) => {
    const response = await post(`admin/work-items/${item!.id}/${action}`, payload)

    expect(response.status, await response.clone().text()).toBe(200)
  }

  return { userId: user.id, item: item!, list, change }
}

test('the work list is narrowed by status, kind, priority and assignee', async () => {
  const { userId, item, list, change } = await handlerWithReport()

  const found = async (query: Record<string, string>) =>
    (await list(query)).map(listed => listed.id)

  expect(await found({ status: 'active', kind: item.kind, priority: item.priority })).toEqual([
    item.id,
  ])
  expect(await found({ kind: 'task' })).toEqual([])
  expect(await found({ priority: item.priority === 'urgent' ? 'low' : 'urgent' })).toEqual([])
  expect(await found({ assignee: 'unassigned' })).toEqual([item.id])
  expect(await found({ assignee: 'me' })).toEqual([])

  await change('assign', { assigneeId: userId })

  expect(await found({ assignee: 'unassigned' })).toEqual([])
  expect(await found({ assignee: 'me' })).toEqual([item.id])
  expect(await found({ assignee: userId })).toEqual([item.id])

  await change('status', { status: 'in_progress', reply: null, overrides: [] })

  expect(await found({ status: 'active' })).toEqual([item.id])

  await change('status', { status: 'dismissed', reply: 'Test-only reply', overrides: [] })

  expect(await found({ status: 'active' })).toEqual([])
  expect(await found({ status: 'dismissed' })).toEqual([item.id])
})
