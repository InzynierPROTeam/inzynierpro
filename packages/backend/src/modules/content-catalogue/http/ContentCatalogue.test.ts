import {
  ContentDocumentsResponse,
  ContentPathsResponse,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { noTeamAccess, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import {
  addFixtureQuestion,
  withdrawFixtureRevision,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'
import {
  decodeBody,
  documentOnTwoPaths,
  draftContent,
  editorAccess,
  expectRefusal,
  learnerOnFirstQuestion,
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

const editor = () =>
  staffAccount(api, {
    role: staffRole,
    permissions: [...editorAccess.permissions, workItemsHandlePermission],
  })

const createTask = async (
  visitor: Awaited<ReturnType<typeof editor>>,
  questionId: string,
  title: string,
) => {
  const response = await client.send(
    visitor,
    'work-items',
    'POST',
    JSON.stringify({
      title,
      description: '',
      priority: 'high',
      targets: [{ type: 'written_question', targetId: questionId }],
    }),
  )

  expect(response.status, await response.clone().text()).toBe(200)
}

const catalogueOfThreeStates = async () => {
  const visitor = await editor()
  const fixture = await createStudyFixture()
  const published = await addFixtureQuestion(fixture.pathId, fixture.documentId)
  const withdrawn = await addFixtureQuestion(fixture.pathId, fixture.documentId)

  await withdrawFixtureRevision(withdrawn.revisionId)

  const draft = await client.created(visitor, {
    documentId: fixture.documentId,
    pathIds: [],
    ...draftContent('Zupełnie nowe pytanie'),
  })

  return { visitor, fixture, published, withdrawn, draft }
}

const ids = (page: { data: ReadonlyArray<{ questionId: string }> }) =>
  page.data.map(question => question.questionId).sort()

describe('written question catalogue', () => {
  test('filters by document, state and path', async () => {
    const { visitor, fixture, published, withdrawn, draft } = await catalogueOfThreeStates()
    const { documentId, pathId } = fixture

    expect(ids(await client.catalogue(visitor, { documentId }))).toEqual(
      [published.id, withdrawn.id, draft.questionId].sort(),
    )
    expect(ids(await client.catalogue(visitor, { documentId, state: 'draft' }))).toEqual([
      draft.questionId,
    ])
    expect(ids(await client.catalogue(visitor, { documentId, state: 'published' }))).toEqual([
      published.id,
    ])
    expect(ids(await client.catalogue(visitor, { documentId, state: 'withdrawn' }))).toEqual([
      withdrawn.id,
    ])
    expect(ids(await client.catalogue(visitor, { documentId, pathId }))).toEqual(
      [published.id, withdrawn.id].sort(),
    )
  })

  test('searches the wording, sorts and pages by offset', async () => {
    const { visitor, fixture, draft } = await catalogueOfThreeStates()
    const { documentId } = fixture

    expect(ids(await client.catalogue(visitor, { documentId, search: 'zupełnie nowe' }))).toEqual([
      draft.questionId,
    ])

    const page = await client.catalogue(visitor, {
      documentId,
      sortBy: 'body',
      sortDirection: 'desc',
      limit: '2',
    })

    expect(page.meta).toMatchObject({ total: 3, page: 1, limit: 2, offset: 0 })
    expect(page.data[0]).toMatchObject({
      questionId: draft.questionId,
      body: 'Zupełnie nowe pytanie',
      state: 'unpublished',
      draftState: 'unverified',
      pathCount: 0,
      openWorkItemCount: 0,
    })
  })

  test('counts and filters open work items and lists them on the question', async () => {
    const { visitor, fixture, published, withdrawn, draft } = await catalogueOfThreeStates()
    const { documentId } = fixture

    await createTask(visitor, published.id, 'Sprawdź odpowiedź')

    const flagged = await client.catalogue(visitor, { documentId, openWorkItems: 'with' })

    expect(ids(flagged)).toEqual([published.id])
    expect(flagged.data[0]).toMatchObject({ openWorkItemCount: 1 })
    expect(ids(await client.catalogue(visitor, { documentId, openWorkItems: 'without' }))).toEqual(
      [withdrawn.id, draft.questionId].sort(),
    )
    expect((await client.workItems(visitor, published.id)).data).toMatchObject([
      { kind: 'task', title: 'Sprawdź odpowiedź', status: 'open', priority: 'high' },
    ])
  })

  test('links the work item opened by a learner report', async () => {
    const visitor = await editor()
    const fixture = await createStudyFixture(studySessionSpecialization)
    const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)
    const learner = await learnerOnFirstQuestion(api, fixture)

    expect((await learner.report()).status).toBe(200)

    const page = await client.catalogue(visitor, {
      documentId: fixture.documentId,
      openWorkItems: 'with',
    })

    expect(page.data).toMatchObject([{ questionId: question.id, openWorkItemCount: 1 }])
    expect((await client.workItems(visitor, question.id)).data).toMatchObject([
      { kind: 'question_issue', status: 'open' },
    ])
  })

  test('shows the answer statistics of a revision', async () => {
    const visitor = await editor()
    const fixture = await createStudyFixture(studySessionSpecialization)
    const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)
    const learner = await learnerOnFirstQuestion(api, fixture)

    await learner.answer(question.answers.find(answer => answer.isCorrect)!.id)

    const revision = await client.revision(visitor, question.id, question.revisionId)

    expect(revision).toMatchObject({ answerCount: 1, correctCount: 1 })
    expect(revision.answers.map(answer => [answer.text, answer.selectionCount])).toEqual(
      expect.arrayContaining([
        ['A', 1],
        ['B', 0],
        ['C', 0],
      ]),
    )
  })

  test('offers the documents with their paths', async () => {
    const visitor = await editor()
    const { documentId, pathIds } = await documentOnTwoPaths()

    const documents = await decodeBody(ContentDocumentsResponse)(
      await client.send(visitor, `content/documents?search=${documentId}`),
    )

    expect(documents.data).toHaveLength(1)
    expect(documents.data[0]?.paths.map(path => path.id).sort()).toEqual([...pathIds].sort())
    expect(documents.data[0]?.paths).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          specialization: {
            code: 'inzynieryjna-drogowa',
            name: 'Inżynieryjna drogowa',
            description: null,
          },
          kind: { code: 'kierowanie', name: 'Kierowania robotami' },
          scope: { code: 'bez-ograniczen', name: 'Bez ograniczeń' },
        }),
      ]),
    )

    const paths = await decodeBody(ContentPathsResponse)(
      await client.send(visitor, 'content/paths?limit=100'),
    )

    expect(paths.data.map(path => path.id)).toEqual(expect.arrayContaining([...pathIds]))
  })

  test('finds one document or path by search text and by identifier', async () => {
    const visitor = await editor()
    const { documentId, pathIds } = await documentOnTwoPaths()

    const documentsFor = async (query: string) =>
      decodeBody(ContentDocumentsResponse)(await client.send(visitor, `content/documents?${query}`))

    const pathsFor = async (query: string) =>
      decodeBody(ContentPathsResponse)(await client.send(visitor, `content/paths?${query}`))

    const chosenDocument = await documentsFor(`id=${documentId}`)
    const chosenPath = await pathsFor(`id=${pathIds[0]}`)

    const namedPath = await pathsFor(
      `search=${encodeURIComponent(chosenPath.data[0]!.name.toUpperCase())}&limit=100`,
    )

    expect(chosenDocument.data.map(document => document.id)).toEqual([documentId])
    expect(chosenDocument.meta.total).toBe(1)
    expect(chosenPath.data.map(path => path.id)).toEqual([pathIds[0]])
    expect(chosenPath.meta.total).toBe(1)
    expect(namedPath.data.map(path => path.id)).toContain(pathIds[0])
    expect((await pathsFor('search=no-such-path')).meta.total).toBe(0)
  })

  test('refuses every read without the content:edit permission', async () => {
    const { published } = await catalogueOfThreeStates()
    const outsider = await staffAccount(api, noTeamAccess)

    for (const path of [
      'written-questions',
      `written-questions/${published.id}`,
      `written-questions/${published.id}/revisions`,
      `written-questions/${published.id}/revisions/${published.revisionId}`,
      `written-questions/${published.id}/path-changes`,
      `written-questions/${published.id}/work-items`,
      'content/documents',
      'content/paths',
    ]) {
      await expectRefusal(await client.send(outsider, path), 403, 'staff_permission_required')
    }
  })
})
