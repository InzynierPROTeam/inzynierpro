import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import type { SubmitAppReportPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import {
  AppReportSubmission,
  MySubmissionsResponse,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { WorkParams } from '@inzpro/api-contracts/modules/work-items/requests'
import {
  Catalogue,
  WorkPage,
  WorkCounts,
  WorkAssigneesResponse,
  WorkPathsResponse,
} from '@inzpro/api-contracts/modules/work-items/responses'
import { databaseLayerFromConfig } from '@inzpro/db'
import { Uuid } from '@inzpro/domain/common/id'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Layer, Schema, Option } from 'effect'
import { SqlError } from 'effect/sql'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { Transaction } from '~backend/database/Transaction.js'
import { adapters } from '~backend/layers.js'
import { submitAppReport } from '~backend/modules/submission-processing/application/SubmitAppReportCommand.js'
import { RedactionService } from '~backend/modules/submissions/application/RedactionService.js'
import { SubmissionReceiptService } from '~backend/modules/submissions/application/SubmissionReceiptService.js'
import { NewAppReport } from '~backend/modules/submissions/domain/AppReportModel.js'
import { WorkItemIntakeService } from '~backend/modules/work-items/application/IntakeService.js'
import { purgeOriginal } from '~backend/modules/work-items/application/PurgeOriginalCommand.js'
import { WorkReader } from '~backend/modules/work-items/application/WorkReader.js'
import { WorkRepository } from '~backend/modules/work-items/application/WorkRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { catalogueTestTime, fixedWallClockLayer } from '~backend/testing/Clock.js'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  learningRequest,
  loginForPreparation,
  technicalConfiguration,
  technicalPathA,
} from '~backend/testing/legacy/Preparation.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import { setFixtureStaffAccess } from '~backend/testing/legacy/StaffFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const decodeAppReport = Schema.decodeUnknownSync(Schema.toCodecJson(AppReportSubmission))
const decodeMySubmissions = Schema.decodeUnknownSync(Schema.toCodecJson(MySubmissionsResponse))

type AppReportBody = typeof SubmitAppReportPayload.Encoded

const bugReport = (overrides: Partial<AppReportBody> = {}): AppReportBody => ({
  category: 'bug',
  text: 'Po zakończeniu sesji licznik pytań pokazuje zero.',
  pageUrl: 'https://app.inzynierpro.pl/pisemny/sesja?krok=3',
  clientVersion: 'web-test',
  ...overrides,
})

const submit = (visitor: TestVisitor, body: AppReportBody) =>
  visitor.jar.fetch(new URL('/api/v1/submissions/app-reports', api.baseUrl), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const submitted = async (visitor: TestVisitor, body: AppReportBody) => {
  const response = await submit(visitor, body)
  expect(response.status, await response.clone().text()).toBe(200)

  return decodeAppReport(await response.json())
}

const mySubmissions = async (visitor: TestVisitor) => {
  const response = await visitor.jar.fetch(new URL('/api/v1/submissions/mine', api.baseUrl))

  expect(response.status, await response.clone().text()).toBe(200)

  return decodeMySubmissions(await response.json())
}

describe('app problem or idea reports', () => {
  test('a failed history write rolls back the report and its work item', async () => {
    const learner = await loginForPreparation(api)
    const report = Schema.decodeSync(NewAppReport)(bugReport())

    const failure = new InfrastructureError({
      service: 'AppReports.test',
      cause: new SqlError.SqlError({
        reason: new SqlError.ConnectionError({ cause: new Error('History unavailable') }),
      }),
    })

    const recordedItems: Array<WorkItemId> = []

    const failingHistory = Layer.effect(
      WorkRepository,
      WorkRepository.use(workRepository =>
        Effect.succeed(
          WorkRepository.of({
            ...workRepository,
            record: (_actor, item) => {
              recordedItems.push(item)

              return Effect.fail(failure)
            },
          }),
        ),
      ),
    ).pipe(Layer.provide(adapters))

    const processing = Layer.merge(
      SubmissionReceiptService.layer,
      WorkItemIntakeService.layer,
    ).pipe(
      Layer.provide(Layer.merge(adapters, failingHistory)),
      Layer.merge(Transaction.layer),
      Layer.provide(databaseLayerFromConfig),
    )

    const error = await Effect.runPromise(
      submitAppReport(learner.userId, report).pipe(
        Effect.flip,
        Effect.provide(processing),
        Effect.scoped,
      ),
    )

    expect(error.cause).toBe(failure.cause)
    expect(recordedItems).toHaveLength(1)

    for (const id of recordedItems) {
      expect(await runFixture(WorkReader.use(reader => reader.item(id)))).toEqual(Option.none())
    }

    expect((await mySubmissions(learner)).data).toEqual([])
    const retried = await submitted(learner, bugReport())
    expect((await mySubmissions(learner)).data).toEqual([retried])
  })

  test('a report keeps its category, text and page and is received, without a path', async () => {
    const learner = await loginForPreparation(api)
    const body = bugReport()

    const created = await submitted(learner, body)

    expect(created).toEqual({
      type: 'app_report',
      id: expect.any(String),
      category: 'bug',
      text: body.text,
      pageUrl: body.pageUrl,
      status: 'received',
      editorReply: null,
      createdAt: expect.any(String),
    })
    expect((await mySubmissions(learner)).data).toEqual([created])
  })

  test('app reports are listed in My reports together with other submissions, newest first', async () => {
    const learner = await loginForPreparation(api)

    expect(
      (await learningRequest(api, learner, '/onboarding', technicalConfiguration)).status,
    ).toBe(200)

    const recalledSetResponse = await learner.jar.fetch(
      new URL(`/api/v1/submissions/paths/${technicalPathA}/recalled-question-sets`, api.baseUrl),
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          examSessionId: technicalConfiguration.examSessionId,
          districtChamberId: null,
          examPart: 'written',
          examDate: null,
          items: [{ text: 'Pytanie z egzaminu.', wordingCertainty: 'unsure', note: null }],
        }),
      },
    )

    expect(recalledSetResponse.status).toBe(200)

    const idea = await submitted(
      learner,
      bugReport({ category: 'idea', text: 'Dodajcie tryb ciemny w czytniku.' }),
    )

    const other = await submitted(learner, bugReport({ category: 'other', text: 'Dziękuję!' }))

    expect((await mySubmissions(learner)).data.map(item => [item.type, item.id])).toEqual([
      ['app_report', other.id],
      ['app_report', idea.id],
      ['recalled_question_set', expect.any(String)],
    ])
  })

  test('blank or too long text, a page without an address or a missing version is refused', async () => {
    const learner = await loginForPreparation(api)

    for (const body of [
      bugReport({ text: '   ' }),
      bugReport({ text: 'x'.repeat(2001) }),
      bugReport({ pageUrl: '/pisemny' }),
      bugReport({ pageUrl: 'http://[nauka' }),
      bugReport({ clientVersion: '' }),
    ]) {
      expect((await submit(learner, body)).status).toBe(400)
    }

    expect((await mySubmissions(learner)).data).toEqual([])
  })

  test('app reports are limited to 10 per learner per day', async () => {
    const learner = await loginForPreparation(api)
    const statuses: Array<number> = []

    for (let attempt = 0; attempt < 11; attempt++) {
      statuses.push((await submit(learner, bugReport())).status)
    }

    expect(statuses).toEqual([...Array.from({ length: 10 }, () => 200), 429])
  })
})

const editorFor = async (visitor: TestVisitor, sourceId: string) => {
  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  await setFixtureStaffAccess(user.id, { role: 'staff', permissions: ['work_items:handle'] })
  const base = '/api/v1/admin/work-items'

  const request = async (path: string, payload?: Record<string, Schema.Json>) =>
    visitor.jar.fetch(
      new URL(base + path, api.baseUrl),
      payload === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
          },
    )

  const [item] = Schema.decodeUnknownSync(WorkPage)(
    await (await request('?sourceId=' + sourceId)).json(),
  ).data

  if (!item) {
    throw new Error('Missing work item')
  }

  const path = '/' + item.id

  return {
    item,
    request,
    change: (action: string, payload: Record<string, Schema.Json>) =>
      request(path + '/' + action, payload),
    redactions: async () => (await request(path + '/redactions')).json(),
    details: async () => (await request(path)).json(),
    history: async () => (await request(path + '/history')).json(),
  }
}

test('work counts, assignees and paths are independently protected and paginated', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const get = (path: string) => learner.jar.fetch(new URL('/api/v1/admin/' + path, api.baseUrl))

  for (const path of ['work-counts', 'work-assignees', 'work-paths']) {
    expect((await get(path)).status).toBe(403)
  }

  await editorFor(learner, report.id)
  const counts = await (await get('work-counts')).json()
  expect(counts).toEqual(Schema.decodeUnknownSync(WorkCounts)(counts))

  const assignees = Schema.decodeUnknownSync(WorkAssigneesResponse)(
    await (await get('work-assignees?limit=1')).json(),
  )

  expect(assignees.data).toHaveLength(1)
  expect(assignees.meta.limit).toBe(1)

  const paths = Schema.decodeUnknownSync(WorkPathsResponse)(
    await (await get('work-paths?limit=1')).json(),
  )

  expect(paths.data).toHaveLength(1)
  expect(paths.meta.limit).toBe(1)

  const assigneesFor = async (query: string) =>
    Schema.decodeUnknownSync(WorkAssigneesResponse)(
      await (await get(`work-assignees?${query}`)).json(),
    )

  const pathsFor = async (query: string) =>
    Schema.decodeUnknownSync(WorkPathsResponse)(await (await get(`work-paths?${query}`)).json())

  const assignee = assignees.data[0]!
  const path = paths.data[0]!

  expect((await assigneesFor(`id=${assignee.id}`)).data).toEqual([assignee])
  expect(
    (
      await assigneesFor(`search=${encodeURIComponent(assignee.name.toUpperCase())}&limit=100`)
    ).data.map(found => found.id),
  ).toContain(assignee.id)
  expect((await assigneesFor('search=no-such-person')).meta.total).toBe(0)
  expect((await pathsFor(`id=${path.id}`)).data).toEqual([path])
  expect(
    (await pathsFor(`search=${encodeURIComponent(path.name.toUpperCase())}&limit=100`)).data,
  ).toContainEqual(path)
  expect((await pathsFor('search=no-such-path')).meta.total).toBe(0)
})

test('changing priority updates the item and records the new priority in its history', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const { change, details, history } = await editorFor(learner, report.id)
  expect((await change('priority', { priority: 'urgent' })).status).toBe(200)
  expect(await details()).toMatchObject({ priority: 'urgent' })
  expect(await history()).toMatchObject({
    data: expect.arrayContaining([expect.objectContaining({ kind: 'priority', value: 'urgent' })]),
  })
})

test('moving and merging update both histories and preserve the author status until a separate rejection', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport({ category: 'idea' }))
  const { item, change, request, details, history } = await editorFor(learner, report.id)
  expect(item.priority).toBe('low')

  const task = await request('', {
    title: 'Review',
    description: 'Test',
    priority: 'normal',
    targets: [],
  })

  expect(task.status).toBe(200)
  const { id } = Schema.decodeUnknownSync(WorkParams)(await task.json())
  expect((await change('move', { targetId: id, sourceId: report.id })).status).toBe(200)
  expect((await change('merge', { targetId: id })).status).toBe(200)
  expect(await details()).toMatchObject({
    status: 'merged',
    mergedInto: id,
  })
  expect(await history()).toMatchObject({
    data: expect.arrayContaining([
      expect.objectContaining({ kind: 'moved' }),
      expect.objectContaining({ kind: 'merged' }),
    ]),
  })
  expect((await change('notes', { note: 'locked' })).status).toBe(409)
  expect((await mySubmissions(learner)).data[0]?.status).toBe('received')
  expect(
    (await request('/' + id + '/detach', { sourceId: report.id, reply: 'Dziękujemy' })).status,
  ).toBe(200)
  expect((await mySubmissions(learner)).data[0]?.status).toBe('rejected')
})

const redactedId = Schema.decodeUnknownSync(
  Schema.Struct({ data: Schema.Tuple([Schema.Struct({ id: Uuid })]) }),
)

test('redacted text disappears from both views until explicitly restored', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const { change, redactions, request, item } = await editorFor(learner, report.id)
  expect((await change('redact', { sourceId: report.id, field: 'text', position: 0 })).status).toBe(
    200,
  )
  expect((await mySubmissions(learner)).data[0]).toMatchObject({ text: '[redacted]' })
  const hidden = await (await request('/' + item.id + '/sources')).json()
  expect(JSON.stringify(hidden)).not.toContain(report.text)
  const [{ id }] = redactedId(await redactions()).data
  expect(await (await request('/' + item.id + '/original/' + id)).json()).toEqual({
    original: report.text,
  })
  expect((await change('restore', { redactionId: id })).status).toBe(200)
  expect((await mySubmissions(learner)).data[0]).toMatchObject({ text: report.text })
  expect((await request('/' + item.id + '/original/' + id)).status).toBe(409)
})

test('a retried purge removes the original only once the thirty day window ends', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const { change, redactions, request, item } = await editorFor(learner, report.id)
  expect((await change('redact', { sourceId: report.id, field: 'text', position: 0 })).status).toBe(
    200,
  )
  const [{ id }] = redactedId(await redactions()).data

  const purge = (days: number) =>
    Effect.runPromise(
      purgeOriginal(id).pipe(
        Effect.provide(
          Layer.mergeAll(
            RedactionService.layer.pipe(
              Layer.provide(adapters),
              Layer.provide(databaseLayerFromConfig),
            ),
            fixedWallClockLayer(DateTime.add(catalogueTestTime, { days })),
          ),
        ),
        Effect.scoped,
      ),
    )

  await purge(29)
  expect((await request('/' + item.id + '/original/' + id)).status).toBe(200)
  await purge(30)
  await purge(31)
  expect((await request('/' + item.id + '/original/' + id)).status).toBe(409)
})

test.each(['move', 'merge'])('the restore window survives a %s and detachment', async action => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const { change, request, redactions } = await editorFor(learner, report.id)
  expect((await change('redact', { sourceId: report.id, field: 'text', position: 0 })).status).toBe(
    200,
  )
  const [{ id }] = redactedId(await redactions()).data

  const task = await request('', {
    title: 'Review',
    description: '',
    priority: 'normal',
    targets: [],
  })

  const { id: targetId } = Schema.decodeUnknownSync(WorkParams)(await task.json())
  expect(
    (await change(action, action === 'move' ? { targetId, sourceId: report.id } : { targetId }))
      .status,
  ).toBe(200)
  const path = '/' + targetId
  expect(await (await request(path + '/redactions')).json()).toMatchObject({ data: [{ id }] })
  expect(
    (await request(path + '/detach', { sourceId: report.id, reply: 'Odrzucono' })).status,
  ).toBe(200)
  expect((await request(path + '/original/' + id)).status).toBe(200)
  expect((await request(path + '/restore', { redactionId: id })).status).toBe(200)
  expect((await mySubmissions(learner)).data[0]).toMatchObject({ text: report.text })
})

test('assignment requires a current grant and revocation preserves the marker', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const { change, details, request } = await editorFor(learner, report.id)
  const other = await loginForPreparation(api)

  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await other.session()).json(),
  )

  const assign = () => change('assign', { assigneeId: user.id })
  expect((await assign()).status).toBe(409)
  await setFixtureStaffAccess(user.id, { role: 'staff', permissions: ['work_items:handle'] })
  expect((await assign()).status).toBe(200)
  expect(await details()).toMatchObject({ assigneeId: user.id, needsReassignment: false })
  await setFixtureStaffAccess(user.id, { role: 'staff', permissions: [] })
  const list = await request('?assignee=' + user.id)
  expect(await list.json()).toMatchObject({
    data: [{ assigneeId: user.id, needsReassignment: true }],
  })
  expect((await assign()).status).toBe(409)
})

test('merging transfers the report into review without a reply', async () => {
  const learner = await loginForPreparation(api)
  const first = await submitted(learner, bugReport())
  const second = await submitted(learner, bugReport())
  const { item, request, change } = await editorFor(learner, first.id)
  const target = await editorFor(learner, second.id)
  expect(item.id).not.toBe(target.item.id)
  expect(
    (await target.change('status', { status: 'in_progress', reply: null, overrides: [] })).status,
  ).toBe(200)
  expect((await change('merge', { targetId: target.item.id })).status).toBe(200)
  expect(await target.details()).toMatchObject({
    submissionCount: 2,
  })
  expect(await target.history()).toMatchObject({
    data: expect.arrayContaining([expect.objectContaining({ kind: 'merged', relatedId: item.id })]),
  })
  expect((await mySubmissions(learner)).data.map(s => s.status)).toEqual(['in_review', 'in_review'])
  const notices = await learner.jar.fetch(new URL('/api/v1/notifications', api.baseUrl))
  expect(await notices.json()).toMatchObject({ data: [] })
  expect((await request('/' + item.id + '/assign', { assigneeId: null })).status).toBe(409)
})

test('a task with a question target cannot merge into an app issue', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const { item, request } = await editorFor(learner, report.id)

  const catalogue = await learner.jar.fetch(
    new URL('/api/v1/admin/work-catalogue?search=&limit=1', api.baseUrl),
  )

  const [question] = Schema.decodeUnknownSync(Catalogue)(await catalogue.json()).data

  if (!question) {
    throw new Error('Missing catalogue question')
  }

  const task = await request('', {
    title: 'Review',
    description: '',
    priority: 'normal',
    targets: [{ type: question.type, targetId: question.id }],
  })

  const { id } = Schema.decodeUnknownSync(WorkParams)(await task.json())
  expect((await request('/' + id + '/merge', { targetId: item.id })).status).toBe(409)
})

test('merging after detachment preserves the restore window on the destination', async () => {
  const learner = await loginForPreparation(api)
  const report = await submitted(learner, bugReport())
  const { request, change, redactions } = await editorFor(learner, report.id)
  expect((await change('redact', { sourceId: report.id, field: 'text', position: 0 })).status).toBe(
    200,
  )
  const [{ id }] = redactedId(await redactions()).data
  expect((await change('detach', { sourceId: report.id, reply: 'Rejected' })).status).toBe(200)

  const task = await request('', {
    title: 'Review',
    description: '',
    priority: 'normal',
    targets: [],
  })

  const { id: targetId } = Schema.decodeUnknownSync(WorkParams)(await task.json())
  expect((await change('merge', { targetId })).status).toBe(200)
  expect((await request('/' + targetId + '/restore', { redactionId: id })).status).toBe(200)
  expect((await mySubmissions(learner)).data[0]).toMatchObject({ text: report.text })
})
