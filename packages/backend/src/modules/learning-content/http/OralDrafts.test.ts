import { QuestionWorkItemsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { DraftVerification } from '@inzpro/api-contracts/modules/learning-content/requests'
import { ChangedOralQuestionsResponse } from '@inzpro/api-contracts/modules/material-updates/responses'
import { NotificationsResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import {
  OralChambersResponse,
  OralQuestionCatalogueResponse,
  OralQuestionDetails,
  OralRegionalLinksResponse,
  OralRevision,
  OralRevisionsResponse,
  OralStructureChangesResponse,
} from '@inzpro/api-contracts/modules/oral-content/responses'
import { OralDraftRef } from '@inzpro/api-contracts/modules/oral-content/responses'
import {
  OralSessionPreviewResponse,
  OralSessionQuestion,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { plainText } from '@inzpro/rich-content/rich-content'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { addFixtureReferenceDocument } from '~backend/testing/legacy/ContentFixtures.js'
import { collectFixtureMaterialUpdate } from '~backend/testing/legacy/MaterialUpdatesFixtures.js'
import {
  addFixtureKnowledgeCheck,
  addFixtureOralCategory,
  addFixtureOralQuestion,
  assignFixtureOralQuestion,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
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

test('creates one oral draft, rejects a stale save and discards an unpublished question', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const categoryId = await addFixtureOralCategory()

  const draft = await decodeBody(OralDraftRef)(
    await send(editor, '', 'POST', { categoryId, ...content }),
  )

  const questionPath = `/${draft.questionId}`
  const draftPath = `${questionPath}/drafts/${draft.revisionId}`

  expect(
    await decodeBody(OralDraftRef)(await send(editor, `${questionPath}/draft`, 'POST')),
  ).toEqual(draft)

  const save = { ...content, answer: paragraphs('Revised answer'), version: draft.version }
  const saved = await decodeBody(OralDraftRef)(await send(editor, draftPath, 'PUT', save))
  expect(saved).toEqual({ ...draft, version: 2 })
  await expectRefusal(await send(editor, draftPath, 'PUT', save), 409, 'oral_draft_conflict')

  const discarded = await send(editor, `${draftPath}?version=${saved.version}`, 'DELETE')
  expect(discarded.status, await discarded.clone().text()).toBe(200)
  expect(await discarded.json()).toEqual({ questionRemoved: true })
  await expectRefusal(
    await send(editor, `${questionPath}/draft`, 'POST'),
    404,
    'oral_question_not_found',
  )
})

const questionFixture = async () => {
  const fixture = await createStudyFixture(studySessionSpecialization)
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

const revision = (editor: TestVisitor, questionId: string, revisionId: string) =>
  send(editor, `/${questionId}/revisions/${revisionId}`, 'GET').then(decodeBody(OralRevision))

const expectNoContent = async (response: Response) =>
  expect(response.status, await response.clone().text()).toBe(204)

test('concurrent opens share the same rich oral draft and simultaneous saves preserve the winner', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const other = await staffAccount(api, editorialAccess)
  const { question } = await questionFixture()

  const [draft, sameDraft] = await Promise.all([
    open(editor, question.id),
    open(other, question.id),
  ])

  expect(sameDraft).toEqual(draft)
  expect(draft.revisionId).not.toBe(question.revisionId)

  const [first, second] = await Promise.all([
    save(editor, draft, { ...content, answer: paragraphs('First revision wins') }),
    save(other, draft, { ...content, answer: paragraphs('Second revision wins') }),
  ])

  expect([first.status, second.status].sort((a, b) => a - b)).toEqual([200, 409])

  const saved = await revision(editor, question.id, draft.revisionId)
  expect(plainText(saved.body.content)).toBe('Test oral question')
  expect(plainText(saved.answer.content)).toBe(
    first.ok ? 'First revision wins' : 'Second revision wins',
  )

  const discarded = await send(
    editor,
    `/${question.id}/drafts/${draft.revisionId}?version=${saved.version}`,
    'DELETE',
  )

  expect(discarded.status, await discarded.clone().text()).toBe(200)
  expect(await discarded.json()).toEqual({ questionRemoved: false })
  expect(await details(editor, question.id)).toMatchObject({
    publishedRevisionId: question.revisionId,
    draft: null,
  })
})

test('records essential source verification and clears it on save before initial publication', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const editorWithoutVerification = await staffAccount(api)
  const categoryId = await addFixtureOralCategory()

  const document = await addFixtureReferenceDocument(undefined, {
    sections: [{ address: 'art:5' }],
  })

  const referenced = {
    ...content,
    references: [
      {
        documentId: document.id,
        address: 'art:5',
        page: null,
        kind: 'direct_basis',
        isCritical: true,
      },
    ],
  }

  const malformed = await send(editor, '', 'POST', {
    categoryId,
    ...content,
    answer: { version: 99, doc: {} },
  })

  expect(malformed.status).toBe(400)

  const draft = await send(editor, '', 'POST', { categoryId, ...referenced }).then(
    decodeBody(OralDraftRef),
  )

  await expectRefusal(await publish(editor, draft, null), 409, 'oral_draft_not_verified')
  await expectRefusal(await verify(editor, draft), 422, 'oral_draft_verification_mismatch')
  await expectRefusal(
    await verify(editorWithoutVerification, draft),
    403,
    'staff_permission_required',
  )

  const evidence: DraftVerification = {
    kind: 'sources',
    references: [
      {
        position: QuestionReferencePosition.make(1),
        editionId: DocumentEditionId.make(document.editionId),
        reasoning: 'The current text supports the answer.',
      },
    ],
  }

  await expectNoContent(await verify(editor, draft, evidence))
  expect(await revision(editor, draft.questionId, draft.revisionId)).toMatchObject({
    verification: { verifierName: 'Anna Nowak' },
    references: [
      {
        verification: {
          editionId: document.editionId,
          reasoning: evidence.references[0]?.reasoning,
        },
      },
    ],
  })

  const saved = await send(editor, `/${draft.questionId}/drafts/${draft.revisionId}`, 'PUT', {
    ...referenced,
    version: draft.version,
    body: paragraphs('Updated from the source'),
  }).then(decodeBody(OralDraftRef))

  expect(await revision(editor, draft.questionId, draft.revisionId)).toMatchObject({
    verification: null,
    references: [{ verification: null }],
  })
  await expectRefusal(await publish(editor, saved, null), 409, 'oral_draft_not_verified')
  await expectNoContent(await verify(editor, saved, evidence))
  expect(await (await publish(editor, saved, null)).json()).toEqual({ workItemId: null })
  expect(await revision(editor, draft.questionId, draft.revisionId)).toMatchObject({
    isCurrent: true,
    changeKind: 'initial',
  })
})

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

test('defaults to the category paths and records order, regional links and path removal without making a revision', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const { fixture, categoryId, question } = await questionFixture()
  const secondPath = await createStudyFixture('60000000-0000-7000-8000-000000000006')
  await assignFixtureOralQuestion(secondPath.pathId, question)
  const learner = await onboardedLearner(api, fixture)

  const session = await learner
    .request('/oral/sessions', { categoryId, questionCount: 1, questionScope: 'path' })
    .then(decodeBody(OralStudySession))

  const assessed = await learner.request(
    `/oral/sessions/${session.id}/questions/1/self-assessment`,
    {
      oralRevisionId: question.revisionId,
      selfAssessment: 'hard',
    },
  )

  expect(assessed.status, await assessed.clone().text()).toBe(200)

  const draft = await send(editor, '', 'POST', { categoryId, ...content }).then(
    decodeBody(OralDraftRef),
  )

  expect(
    (await details(editor, draft.questionId)).paths
      .filter(path => path.assigned)
      .map(path => path.id)
      .sort(),
  ).toEqual([fixture.pathId, secondPath.pathId].sort())

  const deselected = await send(editor, '', 'POST', { categoryId, ...content, pathIds: [] }).then(
    decodeBody(OralDraftRef),
  )

  expect((await details(editor, deselected.questionId)).paths.every(path => !path.assigned)).toBe(
    true,
  )

  await expectNoContent(
    await send(editor, `/${question.id}/paths`, 'PUT', { pathIds: [secondPath.pathId] }),
  )

  const pinned = await learner
    .request(`/oral/sessions/${session.id}/questions/1`)
    .then(decodeBody(OralSessionQuestion))

  expect(pinned.oralRevisionId).toBe(question.revisionId)
  expect((await revision(editor, question.id, question.revisionId)).hardCount).toBe(1)

  const catalogue = () =>
    send(editor, `?categoryId=${categoryId}`, 'GET').then(decodeBody(OralQuestionCatalogueResponse))

  expect((await catalogue()).data.map(row => row.questionId)).toEqual([
    question.id,
    draft.questionId,
    deselected.questionId,
  ])
  await expectNoContent(
    await send(editor, `/${question.id}/order`, 'PUT', {
      neighborId: draft.questionId,
      direction: 'after',
    }),
  )
  expect((await catalogue()).data.map(row => row.questionId)).toEqual([
    draft.questionId,
    question.id,
    deselected.questionId,
  ])

  const chambers = await editor.jar
    .fetch(new URL('/api/v1/admin/content/oral-chambers?limit=1', api.baseUrl))
    .then(decodeBody(OralChambersResponse))

  const [chamber] = chambers.data
  expect(chamber).toBeDefined()
  const linkPath = `/${question.id}/regional-links`
  await expectNoContent(
    await send(editor, linkPath, 'POST', {
      districtChamberId: chamber?.id,
      recalledSetId: null,
      sourceKind: null,
    }),
  )
  const links = await send(editor, linkPath, 'GET').then(decodeBody(OralRegionalLinksResponse))
  expect(links.data).toEqual([
    expect.objectContaining({
      districtChamberId: chamber?.id,
      recalledSetId: null,
      sourceKind: null,
    }),
  ])
  await expectNoContent(await send(editor, `${linkPath}/${links.data[0]?.id}`, 'DELETE'))
  expect(
    (await send(editor, `/${question.id}/revisions`, 'GET').then(decodeBody(OralRevisionsResponse)))
      .meta.total,
  ).toBe(1)

  const history = await send(editor, `/${question.id}/structure-changes`, 'GET').then(
    decodeBody(OralStructureChangesResponse),
  )

  expect(history.data.map(row => row.kind)).toEqual(
    expect.arrayContaining(['chamber_added', 'chamber_removed', 'path_removed', 'reordered']),
  )
})

test('moves a question before a neighbour in either direction', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const { categoryId, question } = await questionFixture()

  const draft = () =>
    send(editor, '', 'POST', { categoryId, ...content, pathIds: [] }).then(decodeBody(OralDraftRef))

  const second = (await draft()).questionId
  const third = (await draft()).questionId

  const order = async () =>
    (
      await send(editor, `?categoryId=${categoryId}`, 'GET').then(
        decodeBody(OralQuestionCatalogueResponse),
      )
    ).data.map(row => row.questionId)

  const moveBefore = async (questionId: string, neighborId: string) =>
    expectNoContent(
      await send(editor, `/${questionId}/order`, 'PUT', { neighborId, direction: 'before' }),
    )

  await moveBefore(third, question.id)

  expect(await order()).toEqual([third, question.id, second])

  await moveBefore(third, second)

  expect(await order()).toEqual([question.id, third, second])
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
