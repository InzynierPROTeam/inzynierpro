import type { SubmitAppReportPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import {
  AppReportSubmission,
  MySubmissionsResponse,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~api/test/api-server.js'
import {
  learningRequest,
  loginForPreparation,
  technicalConfiguration,
  technicalPathA,
} from '~api/test/preparation.js'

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
