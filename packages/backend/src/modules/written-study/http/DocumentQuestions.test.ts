import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { DocumentQuestionItem } from '@inzpro/api-contracts/modules/written-study/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import {
  addFixtureQuestion,
  withdrawFixtureRevision,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const pageOf = <S extends Schema.Top>(item: S) =>
  Schema.Struct({
    data: Schema.Array(item),
    meta: Schema.Struct({
      hasMore: Schema.Boolean,
      nextCursor: Schema.optional(Schema.NullOr(Schema.String)),
    }),
  })

const studyUrl = (pathId: QualificationPathId, path: string) =>
  new URL(`/api/v1/study/paths/${pathId}${path}`, api.baseUrl)

const learnerOnTwoCategories = async () => {
  const fixture = await createStudyFixture(studySessionSpecialization)
  const other = await createStudyFixture(studySessionSpecialization)
  const visitor = await loginForPreparation(api)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const send = (path: string, init?: RequestInit) =>
    visitor.jar.fetch(studyUrl(fixture.pathId, path), init)

  const mark = (questionId: string) => send(`/favorites/${questionId}`, { method: 'PUT' })

  const saveNote = (questionId: string, text: string) =>
    send(`/notes/${questionId}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    })

  const questions = async (documentId: string, search = '') =>
    Schema.decodeUnknownSync(pageOf(DocumentQuestionItem))(
      await (await send(`/documents/${documentId}/questions${search}`)).json(),
    )

  return { fixture, other, send, mark, saveNote, questions }
}

describe('the category question list', () => {
  test('lists only the category’s published questions with their text, favourite mark and note presence', async () => {
    const learner = await learnerOnTwoCategories()
    const first = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    const second = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    await addFixtureQuestion(learner.fixture.pathId, learner.other.documentId)
    await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId, false)

    await learner.mark(first.id)
    await learner.saveNote(second.id, 'Notatka')

    const listed = await learner.questions(learner.fixture.documentId)

    expect(listed.meta).toEqual({ hasMore: false, nextCursor: null })
    expect(listed.data).toHaveLength(2)
    expect(listed.data).toEqual(
      expect.arrayContaining([
        { questionId: first.id, body: 'Test-only question', isFavorite: true, hasNote: false },
        { questionId: second.id, body: 'Test-only question', isFavorite: false, hasNote: true },
      ]),
    )
  })

  test('questions come in cursor pages', async () => {
    const learner = await learnerOnTwoCategories()
    const added = []

    for (let index = 0; index < 3; index++) {
      added.push(await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId))
    }

    const firstPage = await learner.questions(learner.fixture.documentId, '?limit=2')

    expect(firstPage.meta.hasMore).toBe(true)

    const secondPage = await learner.questions(
      learner.fixture.documentId,
      `?limit=2&cursor=${firstPage.meta.nextCursor}`,
    )

    expect(secondPage.meta.hasMore).toBe(false)
    expect(
      [...firstPage.data, ...secondPage.data].map(({ questionId }) => questionId).toSorted(),
    ).toEqual(added.map(({ id }) => id).toSorted())
  })

  test('a withdrawn question leaves the list', async () => {
    const learner = await learnerOnTwoCategories()
    const kept = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    const withdrawn = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)

    await withdrawFixtureRevision(withdrawn.revisionId)

    expect(
      (await learner.questions(learner.fixture.documentId)).data.map(
        ({ questionId }) => questionId,
      ),
    ).toEqual([kept.id])
  })

  test('an unassigned path refuses the list and a malformed cursor is refused', async () => {
    const owner = await learnerOnTwoCategories()
    const stranger = await loginForPreparation(api)

    const refused = await stranger.jar.fetch(
      studyUrl(owner.fixture.pathId, `/documents/${owner.fixture.documentId}/questions`),
    )

    expect(refused.status).toBe(403)

    const malformed = await owner.send(
      `/documents/${owner.fixture.documentId}/questions?cursor=not-a-cursor`,
    )

    expect(malformed.status).toBe(400)
  })
})
