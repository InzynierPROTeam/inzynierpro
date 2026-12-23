import { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
import { DocumentsResponse } from '@inzpro/api-contracts/modules/written-study/responses'
import {
  contentEditPermission,
  teamManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { plainText } from '@inzpro/rich-content/rich-content'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import { revokeFixtureStaffAccessBefore } from '~backend/testing/legacy/StaffFixtures.js'
import { addFixtureQuestion } from '~backend/testing/legacy/WrittenLearningFixtures.js'
import {
  activityOf,
  decodeBody,
  documentOnTwoPaths,
  draftContent,
  editorAccess,
  expectRefusal,
  learnerOnFirstQuestion,
  onboardedLearner,
  staffAccount,
  writtenQuestionsClient,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi
let client: ReturnType<typeof writtenQuestionsClient>

beforeAll(async () => {
  api = await startTestApi()
  client = writtenQuestionsClient(api)
})

afterAll(() => api.close())

const editor = () => staffAccount(api)

const newQuestion = async (visitor: Awaited<ReturnType<typeof editor>>) => {
  const document = await documentOnTwoPaths()
  const content = draftContent()

  const draft = await client.created(visitor, { ...document, ...content })

  return { ...document, content, draft }
}

const publishedQuestion = async () => {
  const fixture = await createStudyFixture()
  const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)

  return { ...fixture, question }
}

describe('written question drafts', () => {
  test('a new question starts as a manual draft of its author on the chosen paths', async () => {
    const visitor = await editor()
    const { draft, content, documentId, pathIds } = await newQuestion(visitor)

    const details = await client.details(visitor, draft.questionId)

    expect(details).toMatchObject({
      state: 'unpublished',
      publishedRevisionId: null,
      document: { id: documentId },
      draft: { revisionId: draft.revisionId, version: 1 },
    })
    expect(details.paths.filter(path => path.assigned).map(path => path.id)).toEqual(
      expect.arrayContaining([...pathIds]),
    )

    const revision = await client.revision(visitor, draft.questionId, draft.revisionId)

    expect(revision).toMatchObject({
      body: content.body,
      origin: 'manual',
      authorName: 'Anna Nowak',
      changeKind: 'initial',
      publishedAt: null,
      answers: content.answers.map(answer => ({ ...answer, selectionCount: 0 })),
    })
    expect(plainText(revision.explanation.content)).toBe('Test-only explanation')
  })

  test('a deselected path is left out of a new question', async () => {
    const visitor = await editor()
    const { documentId, pathIds } = await documentOnTwoPaths()
    const [kept, deselected] = pathIds

    const draft = await client.created(visitor, {
      documentId,
      pathIds: [kept!],
      ...draftContent(),
    })

    const details = await client.details(visitor, draft.questionId)

    expect(Object.fromEntries(details.paths.map(({ id, assigned }) => [id, assigned]))).toEqual({
      [kept!]: true,
      [deselected!]: false,
    })
  })

  test('a new question with no chosen paths goes to every path that includes its document', async () => {
    const visitor = await editor()
    const { documentId, pathIds } = await documentOnTwoPaths()

    const draft = await client.created(visitor, { documentId, ...draftContent() })

    const details = await client.details(visitor, draft.questionId)

    expect(details.paths.filter(path => path.assigned).map(path => path.id)).toEqual(
      expect.arrayContaining([...pathIds]),
    )
  })

  test.each([
    {
      name: 'two equal answers',
      answers: [
        { text: 'A', isCorrect: true },
        { text: 'A', isCorrect: false },
        { text: 'C', isCorrect: false },
      ],
    },
    {
      name: 'two correct answers',
      answers: [
        { text: 'A', isCorrect: true },
        { text: 'B', isCorrect: true },
        { text: 'C', isCorrect: false },
      ],
    },
    {
      name: 'two answers',
      answers: [
        { text: 'A', isCorrect: true },
        { text: 'B', isCorrect: false },
      ],
    },
  ])('refuses $name', async ({ answers }) => {
    const visitor = await editor()
    const document = await documentOnTwoPaths()

    const response = await client.create(visitor, { ...document, ...draftContent(), answers })

    expect(response.status).toBe(400)
  })

  test('refuses an unknown document, a path without the document and an unknown image', async () => {
    const visitor = await editor()
    const { documentId, pathIds } = await documentOnTwoPaths()
    const elsewhere = await createStudyFixture(studySessionSpecialization)

    await expectRefusal(
      await client.create(visitor, {
        documentId: SecureRandom.uuidV7Unsafe(),
        pathIds: [],
        ...draftContent(),
      }),
      404,
      'question_document_not_found',
    )
    await expectRefusal(
      await client.create(visitor, {
        documentId,
        pathIds: [elsewhere.pathId],
        ...draftContent(),
      }),
      422,
      'question_path_unavailable',
    )

    const unknownImage = {
      type: 'image',
      attrs: { assetId: SecureRandom.uuidV7Unsafe(), alt: 'Rysunek', caption: null },
    }

    await expectRefusal(
      await client.create(visitor, {
        documentId,
        pathIds,
        ...draftContent(),
        explanation: { version: 1, doc: { type: 'doc', content: [unknownImage] } },
      }),
      422,
      'question_image_unknown',
    )
  })

  test('a save advances the version and a stale save keeps the newer content', async () => {
    const visitor = await editor()
    const colleague = await staffAccount(api, editorAccess, 'Jan Kowalski')
    const { draft } = await newQuestion(visitor)

    const first = await decodeBody(WrittenDraftRef)(
      await client.save(colleague, draft, { version: 1, ...draftContent('Poprawiona treść') }),
    )

    expect(first.version).toBe(2)

    await expectRefusal(
      await client.save(visitor, draft, { version: 1, ...draftContent('Spóźniona treść') }),
      409,
      'written_draft_conflict',
    )

    expect(await client.revision(visitor, draft.questionId, draft.revisionId)).toMatchObject({
      body: 'Poprawiona treść',
      version: 2,
      authorName: 'Anna Nowak',
    })
  })

  test('a published question keeps its revision while its one draft is edited', async () => {
    const visitor = await editor()
    const { question } = await publishedQuestion()

    const draft = await decodeBody(WrittenDraftRef)(await client.openDraft(visitor, question.id))

    expect(draft.revisionId).not.toBe(question.revisionId)
    expect(await client.revision(visitor, question.id, draft.revisionId)).toMatchObject({
      body: 'Test-only question',
      changeKind: null,
      publishedAt: null,
      isCurrent: false,
    })

    expect(await decodeBody(WrittenDraftRef)(await client.openDraft(visitor, question.id))).toEqual(
      draft,
    )

    await decodeBody(WrittenDraftRef)(
      await client.save(visitor, draft, { version: 1, ...draftContent('Nowe brzmienie') }),
    )

    expect(await client.details(visitor, question.id)).toMatchObject({
      state: 'published',
      publishedRevisionId: question.revisionId,
      draft: { revisionId: draft.revisionId, version: 2 },
    })
    expect(await client.revision(visitor, question.id, question.revisionId)).toMatchObject({
      body: 'Test-only question',
      isCurrent: true,
    })
    expect((await client.revisions(visitor, question.id)).data).toHaveLength(2)
  })

  test('a published revision cannot be saved over or discarded', async () => {
    const visitor = await editor()
    const { question } = await publishedQuestion()
    const target = { questionId: question.id, revisionId: question.revisionId }

    await expectRefusal(
      await client.save(visitor, target, { version: 1, ...draftContent() }),
      409,
      'written_draft_conflict',
    )
    await expectRefusal(
      await client.discard(visitor, { ...target, version: 1 }),
      409,
      'written_draft_conflict',
    )
  })

  test('discarding the only draft of a new question removes the question', async () => {
    const visitor = await editor()
    const { draft, documentId } = await newQuestion(visitor)

    expect(await (await client.discard(visitor, draft)).json()).toEqual({ questionRemoved: true })

    await expectRefusal(
      await client.send(visitor, `written-questions/${draft.questionId}`),
      404,
      'catalogue_question_not_found',
    )
    expect((await client.catalogue(visitor, { documentId })).data).toEqual([])
  })

  test('discarding the draft of a published question keeps the question', async () => {
    const visitor = await editor()
    const { question } = await publishedQuestion()
    const draft = await decodeBody(WrittenDraftRef)(await client.openDraft(visitor, question.id))

    expect(await (await client.discard(visitor, draft)).json()).toEqual({ questionRemoved: false })
    expect(await client.details(visitor, question.id)).toMatchObject({
      state: 'published',
      draft: null,
    })
  })

  test('a stale discard keeps the draft', async () => {
    const visitor = await editor()
    const { draft } = await newQuestion(visitor)

    await decodeBody(WrittenDraftRef)(
      await client.save(visitor, draft, { version: 1, ...draftContent() }),
    )

    await expectRefusal(await client.discard(visitor, draft), 409, 'written_draft_conflict')

    expect((await client.details(visitor, draft.questionId)).draft).toMatchObject({ version: 2 })
  })

  test('a draft of a new question stays out of the learner’s categories', async () => {
    const visitor = await editor()
    const fixture = await createStudyFixture(studySessionSpecialization)
    const { request } = await onboardedLearner(api, fixture)

    await client.created(visitor, {
      documentId: fixture.documentId,
      pathIds: [fixture.pathId],
      ...draftContent(),
    })

    const documents = await decodeBody(DocumentsResponse)(await request('/documents'))

    expect(documents.data.map(document => document.id)).not.toContain(fixture.documentId)
  })

  test('a learner cannot mark or annotate a question that was never published', async () => {
    const visitor = await editor()
    const fixture = await createStudyFixture(studySessionSpecialization)
    const learner = await onboardedLearner(api, fixture)

    const { questionId } = await client.created(visitor, {
      documentId: fixture.documentId,
      pathIds: [fixture.pathId],
      ...draftContent(),
    })

    const put = (path: string, body?: string) =>
      learner.visitor.jar.fetch(
        new URL(`/api/v1/study/paths/${fixture.pathId}/${path}`, api.baseUrl),
        { method: 'PUT', headers: { 'content-type': 'application/json' }, body: body ?? null },
      )

    expect((await put(`favorites/${questionId}`)).status).toBe(404)
    expect((await put(`notes/${questionId}`, JSON.stringify({ text: 'Note' }))).status).toBe(404)
  })

  test('a question that was never published cannot be linked to a task', async () => {
    const visitor = await staffAccount(api, {
      role: staffRole,
      permissions: [contentEditPermission, workItemsHandlePermission],
    })

    const { draft, content } = await newQuestion(visitor)

    const found = await client.send(
      visitor,
      `work-catalogue?search=${encodeURIComponent(content.body)}&limit=20&offset=0`,
    )

    expect(await found.json()).toMatchObject({ data: [] })

    const task = await client.send(
      visitor,
      'work-items',
      'POST',
      JSON.stringify({
        title: 'Check the draft',
        description: '',
        priority: 'normal',
        targets: [{ type: 'written_question', targetId: draft.questionId }],
      }),
    )

    expect(task.status, await task.clone().text()).toBe(409)
  })
})

describe('written question paths', () => {
  test('creating a question and changing its paths are recorded as activity', async () => {
    const visitor = await editor()
    const { draft } = await newQuestion(visitor)

    expect((await client.setPaths(visitor, draft.questionId, [])).status).toBe(204)

    expect(JSON.parse(await activityOf(api, visitor.userId))).toMatchObject({
      data: [
        { operation: 'set_written_question_paths', targetId: draft.questionId },
        { operation: 'create_written_question', targetId: draft.questionId },
      ],
    })
  })

  test('deselecting and reselecting a path is recorded without a new revision', async () => {
    const visitor = await editor()
    const { draft, pathIds } = await newQuestion(visitor)
    const [kept, moved] = pathIds

    expect((await client.setPaths(visitor, draft.questionId, [kept!])).status).toBe(204)
    expect((await client.setPaths(visitor, draft.questionId, pathIds)).status).toBe(204)

    const changes = await client.pathChanges(visitor, draft.questionId)

    expect(changes.data.map(entry => entry.change).sort()).toEqual([
      'added',
      'added',
      'added',
      'removed',
    ])
    expect(changes.data.every(entry => entry.actorName === 'Anna Nowak')).toBe(true)
    expect((await client.revisions(visitor, draft.questionId)).data).toHaveLength(1)
    expect(
      (await client.details(visitor, draft.questionId)).paths.find(path => path.id === moved),
    ).toMatchObject({ assigned: true })
  })

  test('refuses a path without the document', async () => {
    const visitor = await editor()
    const { draft } = await newQuestion(visitor)
    const elsewhere = await createStudyFixture(studySessionSpecialization)

    await expectRefusal(
      await client.setPaths(visitor, draft.questionId, [elsewhere.pathId]),
      422,
      'question_path_unavailable',
    )
  })

  test('removing a question from a path keeps the learner’s history', async () => {
    const visitor = await editor()
    const fixture = await createStudyFixture(studySessionSpecialization)
    const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)
    const learner = await learnerOnFirstQuestion(api, fixture)

    expect((await learner.answer(learner.question.answers[0]!.id)).status).toBe(200)
    expect((await client.setPaths(visitor, question.id, [])).status).toBe(204)
    expect((await learner.reload()).status).toBe(200)
  })
})

describe('written question editing permissions', () => {
  test('a question change is refused when access is revoked while it waits', async () => {
    const visitor = await editor()
    const document = await documentOnTwoPaths()

    const response = await revokeFixtureStaffAccessBefore(visitor.userId, () =>
      client.create(visitor, { ...document, ...draftContent() }),
    )

    await expectRefusal(response, 403, 'staff_permission_required')
  })

  test('every change needs the content:edit permission', async () => {
    const visitor = await editor()

    const outsider = await staffAccount(api, {
      role: staffRole,
      permissions: [teamManagePermission],
    })

    const { draft, documentId, pathIds } = await newQuestion(visitor)

    const attempts = [
      await client.create(outsider, { documentId, pathIds, ...draftContent() }),
      await client.openDraft(outsider, draft.questionId),
      await client.save(outsider, draft, { version: 1, ...draftContent() }),
      await client.discard(outsider, draft),
      await client.setPaths(outsider, draft.questionId, []),
    ]

    for (const response of attempts) {
      await expectRefusal(response, 403, 'staff_permission_required')
    }

    expect((await client.details(visitor, draft.questionId)).draft).toMatchObject({ version: 1 })
  })
})
