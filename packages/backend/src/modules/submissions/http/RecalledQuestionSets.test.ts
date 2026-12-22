import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { PathResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import type { SubmitRecalledQuestionSetPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import {
  MySubmissionsResponse,
  QuestionReportSubmission,
  RecalledQuestionSetSubmission,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { WorkHistoryResponse } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  Catalogue,
  WorkPage,
  WorkSourcesResponse,
} from '@inzpro/api-contracts/modules/work-items/responses'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  learningRequest,
  loginForPreparation,
  technicalConfiguration,
  technicalPathA,
} from '~backend/testing/legacy/Preparation.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import { setFixtureStaffAccess } from '~backend/testing/legacy/StaffFixtures.js'
import { addFixtureQuestion } from '~backend/testing/legacy/WrittenLearningFixtures.js'
import {
  draftContent,
  documentOnTwoPaths,
  writtenQuestionsClient,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const decodeSet = Schema.decodeUnknownSync(Schema.toCodecJson(RecalledQuestionSetSubmission))
const decodeMySubmissions = Schema.decodeUnknownSync(Schema.toCodecJson(MySubmissionsResponse))
const decodePath = Schema.decodeUnknownSync(Schema.toCodecJson(PathResponse))

const goalSession = technicalConfiguration.examSessionId
const laterSessionOfSameChamber = '90000000-0000-7000-8000-000000000003'
const sessionOfAnotherChamber = '90000000-0000-7000-8000-000000000002'
const mazowieckaEngineers = '51000000-0000-7000-8000-000000000007'
const pomorskaEngineers = '51000000-0000-7000-8000-000000000011'
const mazowieckaArchitects = '51000000-0000-7000-8000-000000000023'

type SetBody = typeof SubmitRecalledQuestionSetPayload.Encoded

const recalledItem = (text: string) =>
  ({ text, wordingCertainty: 'meaning_certain', note: null }) as const

const oralSet = (overrides: Partial<SetBody> = {}): SetBody => ({
  examSessionId: goalSession,
  districtChamberId: null,
  examPart: 'oral',
  examDate: '2027-06-10T22:00:00.000Z',
  items: [
    { text: 'Omów zasady odbioru robót zanikających.', wordingCertainty: 'verbatim', note: null },
    {
      text: 'Jakie dokumenty wchodzą w skład dokumentacji budowy?',
      wordingCertainty: 'unsure',
      note: 'Pytanie zadał drugi członek komisji.',
    },
  ],
  ...overrides,
})

const onboardedLearner = async () => {
  const learner = await loginForPreparation(api)

  expect((await learningRequest(api, learner, '/onboarding', technicalConfiguration)).status).toBe(
    200,
  )

  return learner
}

const submit = (visitor: TestVisitor, body: SetBody, pathId: string = technicalPathA) =>
  visitor.jar.fetch(
    new URL(`/api/v1/submissions/paths/${pathId}/recalled-question-sets`, api.baseUrl),
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    },
  )

const submitted = async (visitor: TestVisitor, body: SetBody, pathId: string = technicalPathA) => {
  const response = await submit(visitor, body, pathId)
  expect(response.status, await response.clone().text()).toBe(200)

  return decodeSet(await response.json())
}

const mySubmissions = async (visitor: TestVisitor, query = '') => {
  const response = await visitor.jar.fetch(new URL(`/api/v1/submissions/mine${query}`, api.baseUrl))

  expect(response.status, await response.clone().text()).toBe(200)

  return decodeMySubmissions(await response.json())
}

const readAssignment = async (visitor: TestVisitor) =>
  decodePath(await (await learningRequest(api, visitor, `/paths/${technicalPathA}`)).json()).path

describe('recalled exam question sets', () => {
  test('a set keeps its exam context and every item as sent, and is received', async () => {
    const learner = await onboardedLearner()
    const body = oralSet({ districtChamberId: mazowieckaEngineers })

    const created = await submitted(learner, body)

    expect(created).toMatchObject({
      type: 'recalled_question_set',
      qualificationPathId: technicalPathA,
      examSession: { id: goalSession, name: 'Sesja Wiosenna' },
      districtChamber: { id: mazowieckaEngineers, name: expect.stringContaining('Mazowieck') },
      examPart: 'oral',
      examDate: body.examDate,
      items: body.items,
      status: 'received',
      editorReply: null,
    })
    expect((await mySubmissions(learner)).data).toEqual([created])
  })

  test('a set without a chamber or date is accepted', async () => {
    const learner = await onboardedLearner()

    const created = await submitted(
      learner,
      oralSet({ examPart: 'written', examDate: null, items: [recalledItem('Pytanie pisemne.')] }),
    )

    expect(created).toMatchObject({ districtChamber: null, examDate: null, examPart: 'written' })
  })

  test('another chamber and session in the report leave the learner’s settings unchanged', async () => {
    const learner = await onboardedLearner()

    expect(
      (
        await learningRequest(api, learner, `/paths/${technicalPathA}/district-chamber`, {
          districtChamberId: mazowieckaEngineers,
        })
      ).status,
    ).toBe(200)

    const before = await readAssignment(learner)

    await submitted(
      learner,
      oralSet({ examSessionId: laterSessionOfSameChamber, districtChamberId: pomorskaEngineers }),
    )

    expect(await readAssignment(learner)).toEqual(before)
  })

  test('a session or chamber from another general chamber is refused', async () => {
    const learner = await onboardedLearner()

    for (const body of [
      oralSet({ examSessionId: sessionOfAnotherChamber }),
      oralSet({ districtChamberId: mazowieckaArchitects }),
    ]) {
      const response = await submit(learner, body)

      expect(response.status).toBe(422)
      expect(await response.json()).toMatchObject({
        type: 'recalled_question_set_context_invalid',
      })
    }
  })

  test('a set holds 1 to 20 items, each with non-blank text', async () => {
    const learner = await onboardedLearner()
    const twenty = Array.from({ length: 20 }, (_, index) => recalledItem(`Pytanie ${index + 1}.`))

    for (const items of [
      [],
      [...twenty, recalledItem('Pytanie 21.')],
      [recalledItem('   ')],
      [recalledItem('x'.repeat(2001))],
      [{ ...recalledItem('Pytanie.'), note: 'x'.repeat(1001) }],
    ]) {
      expect((await submit(learner, oralSet({ items }))).status).toBe(400)
    }

    const another = await onboardedLearner()

    expect((await submitted(another, oralSet({ items: twenty }))).items).toHaveLength(20)
  })

  test('a path the learner is not assigned to is refused', async () => {
    const stranger = await loginForPreparation(api)

    expect((await submit(stranger, oralSet())).status).toBe(403)
  })

  test('sets are limited to 5 per learner per day', async () => {
    const learner = await onboardedLearner()
    const statuses: Array<number> = []

    for (let attempt = 0; attempt < 6; attempt++) {
      statuses.push((await submit(learner, oralSet())).status)
    }

    expect(statuses).toEqual([200, 200, 200, 200, 200, 429])
  })
})

describe('my reports with recalled sets', () => {
  test('question reports and recalled sets are listed together newest first across pages', async () => {
    const learner = await loginForPreparation(api)
    const fixture = await createStudyFixture()
    const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)

    await learningRequest(
      api,
      learner,
      '/onboarding',
      Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
    )

    const fixtureSet = (examPart: 'written' | 'oral') =>
      submitted(
        learner,
        oralSet({ examSessionId: fixture.config.examSessionId, examPart }),
        fixture.pathId,
      )

    const firstSet = await fixtureSet('oral')

    const reportResponse = await learner.jar.fetch(
      new URL(`/api/v1/submissions/paths/${fixture.pathId}/question-reports`, api.baseUrl),
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          target: { kind: 'written_question', revisionId: question.revisionId },
          kind: 'unclear_content',
          comment: null,
          location: 'written_session',
          locationId: null,
          clientVersion: 'web-test',
        }),
      },
    )

    expect(reportResponse.status).toBe(200)

    const report = Schema.decodeUnknownSync(Schema.toCodecJson(QuestionReportSubmission))(
      await reportResponse.json(),
    )

    const secondSet = await fixtureSet('written')

    const firstPage = await mySubmissions(learner, '?limit=2')

    expect(firstPage.data.map(item => [item.type, item.id])).toEqual([
      ['recalled_question_set', secondSet.id],
      ['question_report', report.id],
    ])

    const secondPage = await mySubmissions(learner, `?limit=2&cursor=${firstPage.meta.nextCursor}`)

    expect(secondPage).toEqual({ data: [firstSet], meta: { hasMore: false } })
  })
})

const editorFor = async (visitor: TestVisitor, sourceId: string) => {
  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  await setFixtureStaffAccess(user.id, {
    role: 'staff',
    permissions: ['work_items:handle', 'content:edit'],
  })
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
    details: async () => {
      const sources = Schema.decodeUnknownSync(WorkSourcesResponse)(
        await (await request(path + '/sources')).json(),
      )

      return sources.data[0]
    },
  }
}

test('an assessment belongs to the recalled item without replacing its wording', async () => {
  const learner = await onboardedLearner()
  const set = await submitted(learner, oralSet())
  const { change, details } = await editorFor(learner, set.id)

  for (const assessment of ['candidate', 'unusable']) {
    expect(
      (await change('assess', { sourceId: set.id, position: 1, assessment, questionId: null }))
        .status,
    ).toBe(200)
    expect(await details()).toMatchObject({
      recalls: expect.arrayContaining([
        expect.objectContaining({ position: 1, assessment, text: set.items[0]?.text }),
      ]),
    })
  }
})

test('a duplicate points to a catalogue question and only the selected note is redacted', async () => {
  const learner = await onboardedLearner()
  const set = await submitted(learner, oralSet())
  const { change, details } = await editorFor(learner, set.id)

  const response = await learner.jar.fetch(
    new URL('/api/v1/admin/work-catalogue?search=&limit=1', api.baseUrl),
  )

  expect(response.status).toBe(200)
  const [question] = Schema.decodeUnknownSync(Catalogue)(await response.json()).data

  if (!question) {
    throw new Error('Empty catalogue')
  }

  const input = { sourceId: set.id, position: 2 }
  expect(
    (await change('assess', { ...input, assessment: 'duplicate', questionId: question.id })).status,
  ).toBe(200)
  expect((await change('redact', { ...input, field: 'note' })).status).toBe(200)
  expect(await details()).toMatchObject({
    recalls: expect.arrayContaining([
      expect.objectContaining({
        position: 2,
        note: '[redacted]',
        text: set.items[1]?.text,
        assessment: 'duplicate',
        questionId: question.id,
      }),
    ]),
  })
})

test('only an attached candidate can become a recalled draft and its source remains in history', async () => {
  const visitor = await onboardedLearner()
  const set = await submitted(visitor, oralSet())
  const { item, request, change } = await editorFor(visitor, set.id)
  const client = writtenQuestionsClient(api)
  const recall = { itemId: item.id, sourceId: set.id, position: RecalledQuestionPosition.make(1) }
  const payload = { ...(await documentOnTwoPaths()), ...draftContent(set.items[0]!.text), recall }
  expect((await client.create(visitor, payload)).status).toBe(409)
  expect(
    (
      await change('assess', {
        sourceId: set.id,
        position: 1,
        assessment: 'candidate',
        questionId: null,
      })
    ).status,
  ).toBe(200)
  const draft = await client.created(visitor, payload)
  expect(await client.revision(visitor, draft.questionId, draft.revisionId)).toMatchObject({
    origin: 'recalled',
    body: payload.body,
  })

  const history = Schema.decodeUnknownSync(WorkHistoryResponse)(
    await (await request('/' + item.id + '/history')).json(),
  )

  expect(history.data).toContainEqual(
    expect.objectContaining({
      kind: 'developed',
      value: 'written_question',
      sourceId: set.id,
      position: 1,
      relatedId: draft.questionId,
    }),
  )
})
