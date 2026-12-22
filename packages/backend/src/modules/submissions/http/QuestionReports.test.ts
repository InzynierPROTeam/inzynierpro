import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { NotificationsResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { ReportQuestionPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import {
  MySubmissionsResponse,
  QuestionReportSubmission,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { WorkParams } from '@inzpro/api-contracts/modules/work-items/requests'
import {
  WorkHistoryResponse,
  WorkSourcesResponse,
  WorkPage,
} from '@inzpro/api-contracts/modules/work-items/responses'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureKnowledgeCheck,
  addFixtureOralCategory,
  addFixtureOralQuestion,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import { setFixtureStaffAccess } from '~backend/testing/legacy/StaffFixtures.js'
import { changeFixtureQuestionReportStatus } from '~backend/testing/legacy/SubmissionsFixtures.js'
import {
  addFixtureQuestion,
  publishFixtureRevision,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const decodeReport = Schema.decodeUnknownSync(Schema.toCodecJson(QuestionReportSubmission))
const decodeMySubmissions = Schema.decodeUnknownSync(Schema.toCodecJson(MySubmissionsResponse))

const sessionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a'

type ReportBody = typeof ReportQuestionPayload.Encoded

const learnerWithQuestion = async () => {
  const visitor = await loginForPreparation(api)
  const fixture = await createStudyFixture()
  const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const writtenReport = (overrides: Partial<ReportBody> = {}): ReportBody => ({
    target: { kind: 'written_question', revisionId: question.revisionId },
    kind: 'wrong_answer',
    comment: null,
    location: 'written_session',
    locationId: sessionId,
    clientVersion: 'web-test',
    ...overrides,
  })

  return { visitor, fixture, question, writtenReport }
}

const report = (visitor: TestVisitor, pathId: string, body: ReportBody) =>
  visitor.jar.fetch(new URL(`/api/v1/submissions/paths/${pathId}/question-reports`, api.baseUrl), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const reported = async (visitor: TestVisitor, pathId: string, body: ReportBody) => {
  const response = await report(visitor, pathId, body)
  expect(response.status, await response.clone().text()).toBe(200)

  return decodeReport(await response.json())
}

const mySubmissions = async (visitor: TestVisitor, query = '') => {
  const response = await visitor.jar.fetch(new URL(`/api/v1/submissions/mine${query}`, api.baseUrl))

  expect(response.status, await response.clone().text()).toBe(200)

  return decodeMySubmissions(await response.json())
}

describe('question error reports', () => {
  test('a report records the question revision, path, location and client version as received', async () => {
    const learner = await learnerWithQuestion()

    const created = await reported(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({ comment: 'Option B is also correct.' }),
    )

    expect(created).toMatchObject({
      type: 'question_report',
      qualificationPathId: learner.fixture.pathId,
      kind: 'wrong_answer',
      question: {
        kind: 'written_question',
        revisionId: learner.question.revisionId,
        text: 'Test-only question',
      },
      comment: 'Option B is also correct.',
      location: 'written_session',
      status: 'received',
      editorReply: null,
    })
    expect((await mySubmissions(learner.visitor)).data).toEqual([created])
  })

  test('"other" requires a comment and accepts one', async () => {
    const learner = await learnerWithQuestion()

    const withoutComment = await report(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({ kind: 'other' }),
    )

    expect(withoutComment.status).toBe(422)
    expect(await withoutComment.json()).toMatchObject({ type: 'question_report_comment_required' })

    expect(
      (
        await reported(
          learner.visitor,
          learner.fixture.pathId,
          learner.writtenReport({ kind: 'other', comment: 'The picture is missing.' }),
        )
      ).kind,
    ).toBe('other')
  })

  test('a comment longer than 2000 characters is refused', async () => {
    const learner = await learnerWithQuestion()

    const response = await report(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({ comment: 'x'.repeat(2001) }),
    )

    expect(response.status).toBe(400)
  })

  test('the same kind on the same revision is refused while open and accepted after resolution', async () => {
    const learner = await learnerWithQuestion()
    const first = await reported(learner.visitor, learner.fixture.pathId, learner.writtenReport())

    const duplicate = await report(learner.visitor, learner.fixture.pathId, learner.writtenReport())

    expect(duplicate.status).toBe(409)
    expect(await duplicate.json()).toMatchObject({ type: 'question_already_reported' })

    await reported(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({ kind: 'language_error' }),
    )

    await changeFixtureQuestionReportStatus(first.id, 'in_review')

    expect(
      (await report(learner.visitor, learner.fixture.pathId, learner.writtenReport())).status,
    ).toBe(409)

    await changeFixtureQuestionReportStatus(first.id, 'resolved', 'Fixed in the next revision.')

    const again = await reported(learner.visitor, learner.fixture.pathId, learner.writtenReport())

    expect(again.id).not.toBe(first.id)
  })

  test('another learner may report the same problem', async () => {
    const learner = await learnerWithQuestion()
    const other = await loginForPreparation(api)

    await learningRequest(
      api,
      other,
      '/onboarding',
      Schema.encodeSync(CompleteOnboardingPayload)(learner.fixture.config),
    )

    await reported(learner.visitor, learner.fixture.pathId, learner.writtenReport())
    await reported(other, learner.fixture.pathId, learner.writtenReport())

    expect((await mySubmissions(other)).data).toHaveLength(1)
  })

  test('oral questions and knowledge checks on the path can be reported', async () => {
    const learner = await learnerWithQuestion()
    const categoryId = await addFixtureOralCategory()
    const oral = await addFixtureOralQuestion(learner.fixture.pathId, categoryId, 1)

    const check = await addFixtureKnowledgeCheck(oral.id, oral.revisionId, 'true_false', [
      { text: 'Prawda', isCorrect: true },
      { text: 'Fałsz', isCorrect: false },
    ])

    const oralReport = await reported(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({
        target: { kind: 'oral_question', revisionId: oral.revisionId },
        location: 'oral_session',
      }),
    )

    const checkReport = await reported(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({
        target: { kind: 'knowledge_check', revisionId: check.revisionId },
        location: 'quiz',
      }),
    )

    expect(oralReport.question).toEqual({
      kind: 'oral_question',
      revisionId: oral.revisionId,
      text: 'Test-only oral question',
    })
    expect(checkReport.question).toEqual({
      kind: 'knowledge_check',
      revisionId: check.revisionId,
      text: 'Test-only true_false check',
    })
  })

  test('a question outside the path or unpublished is not found', async () => {
    const learner = await learnerWithQuestion()
    const otherFixture = await createStudyFixture('60000000-0000-7000-8000-000000000006')
    const elsewhere = await addFixtureQuestion(otherFixture.pathId, otherFixture.documentId)

    const draft = await addFixtureQuestion(
      learner.fixture.pathId,
      learner.fixture.documentId,
      false,
    )

    for (const revisionId of [elsewhere.revisionId, draft.revisionId]) {
      const response = await report(
        learner.visitor,
        learner.fixture.pathId,
        learner.writtenReport({ target: { kind: 'written_question', revisionId } }),
      )

      expect(response.status).toBe(404)
      expect(await response.json()).toMatchObject({ type: 'question_report_target_not_found' })
    }
  })

  test('a path the learner is not assigned to is refused', async () => {
    const learner = await learnerWithQuestion()
    const stranger = await loginForPreparation(api)

    const response = await report(stranger, learner.fixture.pathId, learner.writtenReport())

    expect(response.status).toBe(403)
  })

  test('question reports are limited to 30 per learner per day', async () => {
    const learner = await learnerWithQuestion()
    const statuses: Array<number> = []

    for (let attempt = 0; attempt < 31; attempt++) {
      statuses.push(
        (await report(learner.visitor, learner.fixture.pathId, learner.writtenReport())).status,
      )
    }

    expect(statuses.slice(0, 30)).toEqual([200, ...Array.from({ length: 29 }, () => 409)])
    expect(statuses[30]).toBe(429)
  })
})

describe('my reports', () => {
  test('lists the learner’s reports newest first with cursor pages and statuses', async () => {
    const learner = await learnerWithQuestion()
    const first = await reported(learner.visitor, learner.fixture.pathId, learner.writtenReport())

    const second = await reported(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({ kind: 'unclear_content' }),
    )

    const third = await reported(
      learner.visitor,
      learner.fixture.pathId,
      learner.writtenReport({ kind: 'outdated_legal_basis' }),
    )

    await changeFixtureQuestionReportStatus(first.id, 'rejected', 'The answer is correct.')

    const firstPage = await mySubmissions(learner.visitor, '?limit=2')

    expect(firstPage.data.map(item => item.id)).toEqual([third.id, second.id])
    expect(firstPage.meta.hasMore).toBe(true)

    const secondPage = await mySubmissions(
      learner.visitor,
      `?limit=2&cursor=${firstPage.meta.nextCursor}`,
    )

    expect(secondPage.data).toEqual([
      { ...first, status: 'rejected', editorReply: 'The answer is correct.' },
    ])
    expect(secondPage.meta.hasMore).toBe(false)
  })

  test('an account without reports sees an empty list', async () => {
    const visitor = await loginForPreparation(api)

    expect(await mySubmissions(visitor)).toEqual({ data: [], meta: { hasMore: false } })
  })
})

test('editors see one high priority item per question and learners cannot read the queue', async () => {
  const { visitor, fixture, writtenReport, question } = await learnerWithQuestion()
  const created = await reported(visitor, fixture.pathId, writtenReport())
  const revision = await publishFixtureRevision(question.id)

  const secondReport = await reported(
    visitor,
    fixture.pathId,
    writtenReport({
      kind: 'language_error',
      target: { kind: 'written_question', revisionId: revision.revisionId },
    }),
  )

  const url = new URL(
    '/api/v1/admin/work-items?sourceId=' + created.id + '&pathId=' + fixture.pathId,
    api.baseUrl,
  )

  expect((await visitor.jar.fetch(url)).status).toBe(403)

  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  await setFixtureStaffAccess(user.id, { role: 'admin', permissions: [] })
  const response = await visitor.jar.fetch(url)
  expect(response.status).toBe(200)
  const page = Schema.decodeUnknownSync(WorkPage)(await response.json())
  expect(page).toMatchObject({
    data: [{ priority: 'high', submissionCount: 2, status: 'open' }],
    meta: { total: 1 },
  })
  const item = new URL('/api/v1/admin/work-items/' + page.data[0]?.id, api.baseUrl)

  const change = async (action: string, body: Record<string, Schema.Json>) =>
    visitor.jar.fetch(new URL(item.pathname + '/' + action, api.baseUrl), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })

  expect((await change('assign', { assigneeId: user.id })).status).toBe(200)
  expect((await change('status', { status: 'dismissed', reply: null, overrides: [] })).status).toBe(
    409,
  )
  const details = await visitor.jar.fetch(item)
  expect(details.status).toBe(200)
  const profile = await details.json()
  expect(profile).toMatchObject({ title: null })
  expect(profile).not.toHaveProperty('history')
  expect(profile).not.toHaveProperty('sources')
  expect(profile).not.toHaveProperty('redactions')
  expect(profile).not.toHaveProperty('targets')

  const read = async (resource: string, page: number) => {
    const response = await visitor.jar.fetch(
      new URL(item.href + '/' + resource + '?limit=1&page=' + page),
    )

    expect(response.status).toBe(200)

    const result = await response.json()
    expect(
      Object.keys(
        Schema.decodeUnknownSync(Schema.Record(Schema.String, Schema.Unknown))(result),
      ).sort(),
    ).toEqual(['data', 'meta'])

    return result
  }

  expect(await read('targets', 1)).toMatchObject({
    data: [{ targetId: question.id }],
    meta: { total: 1 },
  })

  const otherTarget = await visitor.jar.fetch(
    new URL(item.href + '/targets?targetId=' + created.id),
  )

  expect(await otherTarget.json()).toMatchObject({ data: [], meta: { total: 0 } })
  expect(await read('redactions', 1)).toMatchObject({ data: [], meta: { total: 0 } })
  const first = Schema.decodeUnknownSync(WorkSourcesResponse)(await read('sources', 1))
  const second = Schema.decodeUnknownSync(WorkSourcesResponse)(await read('sources', 2))
  expect(first.meta).toMatchObject({ total: 2, limit: 1, offset: 0 })
  expect(second.meta.offset).toBe(1)
  expect(second.data[0]?.id).not.toBe(first.data[0]?.id)
  expect([...first.data, ...second.data]).toContainEqual(
    expect.objectContaining({
      id: created.id,
      clientVersion: 'web-test',
      current: false,
      questionText: 'Test-only question',
      solution: expect.objectContaining({ content: expect.anything(), assets: expect.any(Array) }),
    }),
  )
  const history = Schema.decodeUnknownSync(WorkHistoryResponse)(await read('history', 1))
  const older = Schema.decodeUnknownSync(WorkHistoryResponse)(await read('history', 2))
  expect(older.data[0]?.id).not.toBe(history.data[0]?.id)

  const close = {
    status: 'done',
    reply: 'Dziękujemy',
    overrides: [{ sourceId: created.id, reply: 'Poprawiono' }],
  }

  expect((await change('status', close)).status).toBe(200)
  expect((await mySubmissions(visitor)).data).toMatchObject(
    expect.arrayContaining([
      expect.objectContaining({ id: created.id, status: 'resolved', editorReply: 'Poprawiono' }),
    ]),
  )

  const reportIds = [created.id, secondReport.id].sort()
  const twiceResolvedReportIds = [...reportIds, ...reportIds].sort()

  const resolvedReportIds = async () =>
    Schema.decodeUnknownSync(Schema.toCodecJson(NotificationsResponse))(
      await (
        await visitor.jar.fetch(new URL('/api/v1/notifications?limit=100', api.baseUrl))
      ).json(),
    )
      .data.flatMap(notice =>
        notice.kind === 'report_resolved' && notice.submission.type === 'question_report'
          ? [notice.submission.id]
          : [],
      )
      .sort()

  expect(await resolvedReportIds()).toEqual(reportIds)
  expect(
    (await change('status', { status: 'in_progress', reply: null, overrides: [] })).status,
  ).toBe(200)
  expect(await resolvedReportIds()).toEqual(reportIds)
  expect((await change('status', close)).status).toBe(200)
  expect(await resolvedReportIds()).toEqual(twiceResolvedReportIds)
  const next = await reported(visitor, fixture.pathId, writtenReport())

  const nextPage = await visitor.jar.fetch(
    new URL('/api/v1/admin/work-items?sourceId=' + next.id, api.baseUrl),
  )

  expect(await nextPage.json()).toMatchObject({ data: [{ previousId: page.data[0]?.id }] })
  expect(
    (await change('status', { status: 'in_progress', reply: null, overrides: [] })).status,
  ).toBe(409)
  expect(await resolvedReportIds()).toEqual(twiceResolvedReportIds)

  const task = await visitor.jar.fetch(new URL('/api/v1/admin/work-items', api.baseUrl), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Review',
      description: '',
      priority: 'normal',
      targets: [{ type: 'written_question', targetId: question.id }],
    }),
  })

  const { id } = Schema.decodeUnknownSync(WorkParams)(await task.json())

  const manual = await visitor.jar.fetch(
    new URL('/api/v1/admin/work-items/' + id + '/targets', api.baseUrl),
  )

  expect(await manual.json()).toMatchObject({
    data: [{ questionText: 'Test-only revised question' }],
  })
})
