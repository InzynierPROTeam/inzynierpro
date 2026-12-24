import { QuestionWorkItemsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { DraftVerification } from '@inzpro/api-contracts/modules/learning-content/requests'
import { ChangedOralQuestionsResponse } from '@inzpro/api-contracts/modules/material-updates/responses'
import { NotificationsResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import { OralQuestionDetails } from '@inzpro/api-contracts/modules/oral-content/responses'
import { OralDraftRef } from '@inzpro/api-contracts/modules/oral-content/responses'
import {
  OralSessionPreviewResponse,
  OralSessionQuestion,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { collectFixtureMaterialUpdate } from '~backend/testing/legacy/MaterialUpdatesFixtures.js'
import {
  addFixtureKnowledgeCheck,
  addFixtureOralCategory,
  addFixtureOralQuestion,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { createMaterialUpdateFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import {
  decodeBody,
  editorialAccess,
  expectRefusal,
  onboardedLearner,
  staffAccount,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api?.close())

const send = <Payload>(visitor: TestVisitor, path: string, method: string, payload?: Payload) =>
  visitor.jar.fetch(new URL(`/api/v1/admin/oral-questions${path}`, api.baseUrl), {
    method,
    headers: { 'content-type': 'application/json' },
    body: payload ? JSON.stringify(payload) : null,
  })

const content = {
  body: paragraphs('Test oral question'),
  answer: paragraphs('Test practical answer'),
  references: [],
}

const questionFixture = async () => {
  const fixture = await createMaterialUpdateFixture('oralDrafts')
  const categoryId = await addFixtureOralCategory()
  const question = await addFixtureOralQuestion(fixture.pathId, categoryId, 1)

  return { fixture, categoryId, question }
}

const open = (editor: TestVisitor, questionId: string) =>
  send(editor, `/${questionId}/draft`, 'POST').then(decodeBody(OralDraftRef))

const expert: DraftVerification = { kind: 'expert', reasoning: 'Verified by practical judgement.' }

const verify = (
  editor: TestVisitor,
  draft: OralDraftRef,
  verification: DraftVerification = expert,
) =>
  send(editor, `/${draft.questionId}/drafts/${draft.revisionId}/verification`, 'PUT', {
    version: draft.version,
    verification,
  })

const publish = (editor: TestVisitor, draft: OralDraftRef, changeKind: string | null) =>
  send(editor, `/${draft.questionId}/drafts/${draft.revisionId}/publication`, 'POST', {
    version: draft.version,
    changeKind,
  })

const save = (editor: TestVisitor, draft: OralDraftRef, body = content) =>
  send(editor, `/${draft.questionId}/drafts/${draft.revisionId}`, 'PUT', {
    ...body,
    version: draft.version,
  })

const details = (editor: TestVisitor, questionId: string) =>
  send(editor, `/${questionId}`, 'GET').then(decodeBody(OralQuestionDetails))

const expectNoContent = async (response: Response) =>
  expect(response.status, await response.clone().text()).toBe(204)

test('cosmetic publication preserves coverage and checks while substantive publication flags checks and keeps pinned revisions', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const { fixture, categoryId, question } = await questionFixture()
  await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', [
    { text: 'True', isCorrect: true },
    { text: 'False', isCorrect: false },
  ])
  const learner = await onboardedLearner(api, fixture)
  await collectFixtureMaterialUpdate(fixture.pathId)

  const session = await learner
    .request('/oral/sessions', {
      categoryId,
      questionCount: 1,
      questionScope: 'path',
    })
    .then(decodeBody(OralStudySession))

  const pinned = () =>
    learner
      .request(`/oral/sessions/${session.id}/questions/1`)
      .then(decodeBody(OralSessionQuestion))

  const preview = () =>
    learner
      .request(`/oral/preview?categoryId=${categoryId}`)
      .then(decodeBody(OralSessionPreviewResponse))

  expect((await pinned()).oralRevisionId).toBe(question.revisionId)

  const assessed = await learner.request(
    `/oral/sessions/${session.id}/questions/1/self-assessment`,
    {
      oralRevisionId: question.revisionId,
      selfAssessment: 'hard',
    },
  )

  expect(assessed.status, await assessed.clone().text()).toBe(200)
  expect((await preview())?.category.completedQuestionCount).toBe(1)

  const cosmetic = await open(editor, question.id)
  await expectNoContent(await verify(editor, cosmetic))
  await expectRefusal(await publish(editor, cosmetic, null), 422, 'change_kind_mismatch')
  expect(await (await publish(editor, cosmetic, 'cosmetic')).json()).toEqual({ workItemId: null })
  expect((await details(editor, question.id)).knowledgeChecksToReapprove).toBe(0)
  expect((await preview())?.category.completedQuestionCount).toBe(1)

  const substantive = await open(editor, question.id)
  const saved = await save(editor, substantive).then(decodeBody(OralDraftRef))
  await expectNoContent(await verify(editor, saved))
  expect(await (await publish(editor, saved, 'substantive')).json()).toEqual({ workItemId: null })
  expect((await details(editor, question.id)).knowledgeChecksToReapprove).toBe(1)
  expect((await preview())?.category.completedQuestionCount).toBe(0)
  expect((await pinned()).oralRevisionId).toBe(question.revisionId)

  const withdrawalPath = `/${question.id}/revisions/${saved.revisionId}/withdrawal`
  expect((await send(editor, withdrawalPath, 'POST', { reason: '' })).status).toBe(400)
  await expectNoContent(
    await send(editor, withdrawalPath, 'POST', { reason: 'Correct the preparation guidance.' }),
  )
  expect(await preview()).toBeNull()

  await collectFixtureMaterialUpdate(fixture.pathId)

  const notices = await learner.visitor.jar
    .fetch(new URL('/api/v1/notifications?limit=100', api.baseUrl))
    .then(decodeBody(NotificationsResponse))

  const changes = []

  for (const notice of notices.data) {
    if (
      notice.kind !== 'material_update' ||
      notice.materialUpdate.qualificationPathId !== fixture.pathId
    ) {
      continue
    }

    const url = new URL(
      `/api/v1/paths/${fixture.pathId}/material-updates/${notice.materialUpdate.id}/oral-questions?limit=100`,
      api.baseUrl,
    )

    let cursor: string | undefined

    do {
      if (cursor) {
        url.searchParams.set('cursor', cursor)
      }

      const page = await learner.visitor.jar
        .fetch(url)
        .then(decodeBody(ChangedOralQuestionsResponse))

      changes.push(...page.data.filter(change => change.questionId === question.id))
      cursor = page.meta.nextCursor
    } while (cursor)
  }

  expect(changes).toContainEqual(expect.objectContaining({ change: 'withdrawn' }))

  const replacement = await open(editor, question.id)

  const discarded = await send(
    editor,
    `/${question.id}/drafts/${replacement.revisionId}?version=${replacement.version}`,
    'DELETE',
  )

  expect(discarded.status, await discarded.clone().text()).toBe(200)
  expect(await details(editor, question.id)).toMatchObject({
    state: 'withdrawn',
    publishedRevisionId: saved.revisionId,
    draft: null,
  })
})

test('an oral issue opens a draft and offers closure after publication', async () => {
  const { fixture, question } = await questionFixture()
  const { visitor } = await onboardedLearner(api, fixture)

  const report = await visitor.jar.fetch(
    new URL(`/api/v1/submissions/paths/${fixture.pathId}/question-reports`, api.baseUrl),
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: { kind: 'oral_question', revisionId: question.revisionId },
        kind: 'wrong_answer',
        comment: null,
        location: 'oral_session',
        locationId: null,
        clientVersion: 'web-test',
      }),
    },
  )

  expect(report.status).toBe(200)

  const editor = await staffAccount(api, {
    role: 'staff',
    permissions: [...editorialAccess.permissions, 'work_items:handle'],
  })

  const items = await send(editor, `/${question.id}/work-items`, 'GET').then(
    decodeBody(QuestionWorkItemsResponse),
  )

  const workItemId = items.data[0]!.id

  const draft = await send(editor, `/${question.id}/draft?workItemId=${workItemId}`, 'POST').then(
    decodeBody(OralDraftRef),
  )

  expect((await verify(editor, draft)).status).toBe(204)
  expect(await (await publish(editor, draft, 'substantive')).json()).toEqual({ workItemId })
})
