import { OralCategoryQuestionItem } from '@inzpro/api-contracts/modules/oral-study/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureOralCategory,
  addFixtureOralQuestion,
  withdrawFixtureOralRevision,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'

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

const oralUrl = (pathId: string, path: string) =>
  new URL(`/api/v1/study/paths/${pathId}/oral${path}`, api.baseUrl)

const oralLearner = async () => {
  const fixture = await createStudyFixture(studySessionSpecialization)
  const visitor = await loginForPreparation(api)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const send = (path: string, init?: RequestInit) =>
    visitor.jar.fetch(oralUrl(fixture.pathId, path), init)

  const mark = (questionId: string) => send(`/favorites/${questionId}`, { method: 'PUT' })

  const saveNote = (questionId: string, text: string) =>
    send(`/notes/${questionId}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    })

  const questions = async (categoryId: string, search = '') =>
    Schema.decodeUnknownSync(pageOf(OralCategoryQuestionItem))(
      await (await send(`/categories/${categoryId}/questions${search}`)).json(),
    )

  return { fixture, send, mark, saveNote, questions }
}

describe('the oral category question list', () => {
  test('lists the category’s published questions in category order with their text, favourite mark and note presence', async () => {
    const learner = await oralLearner()
    const category = await addFixtureOralCategory('Prawo budowlane')
    const other = await addFixtureOralCategory('Wiedza techniczna')
    const second = await addFixtureOralQuestion(learner.fixture.pathId, category, 2)
    const first = await addFixtureOralQuestion(learner.fixture.pathId, category, 1)
    await addFixtureOralQuestion(learner.fixture.pathId, category, 3, false)
    await addFixtureOralQuestion(learner.fixture.pathId, other, 1)

    await learner.mark(second.id)
    await learner.saveNote(second.id, 'Notatka')

    const listed = await learner.questions(category)

    expect(listed.meta).toEqual({ hasMore: false, nextCursor: null })
    expect(listed.data).toMatchObject([
      {
        questionId: first.id,
        body: { content: { version: 1, doc: { type: 'doc' } } },
        isFavorite: false,
        hasNote: false,
      },
      { questionId: second.id, isFavorite: true, hasNote: true },
    ])
  })

  test('questions come in cursor pages and a withdrawn question leaves the list', async () => {
    const learner = await oralLearner()
    const category = await addFixtureOralCategory()
    const added = []

    for (let position = 1; position <= 4; position++) {
      added.push(await addFixtureOralQuestion(learner.fixture.pathId, category, position))
    }

    await withdrawFixtureOralRevision(added[3]!.revisionId)

    const firstPage = await learner.questions(category, '?limit=2')

    expect(firstPage.meta.hasMore).toBe(true)

    const secondPage = await learner.questions(
      category,
      `?limit=2&cursor=${firstPage.meta.nextCursor}`,
    )

    expect(secondPage.meta.hasMore).toBe(false)
    expect([...firstPage.data, ...secondPage.data].map(({ questionId }) => questionId)).toEqual(
      added.slice(0, 3).map(({ id }) => id),
    )
  })

  test('an unassigned path refuses the list and a malformed cursor is refused', async () => {
    const owner = await oralLearner()
    const category = await addFixtureOralCategory()
    const stranger = await loginForPreparation(api)

    const refused = await stranger.jar.fetch(
      oralUrl(owner.fixture.pathId, `/categories/${category}/questions`),
    )

    expect(refused.status).toBe(403)

    const malformed = await owner.send(`/categories/${category}/questions?cursor=not-a-cursor`)

    expect(malformed.status).toBe(400)
  })
})
