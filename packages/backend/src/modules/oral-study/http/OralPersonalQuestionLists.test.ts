import {
  OralFavoriteQuestionItem,
  OralQuestionNoteItem,
} from '@inzpro/api-contracts/modules/oral-study/responses'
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

type ListQuery = {
  categoryId?: string
  cursor?: string | null | undefined
  limit?: number
}

const listQuery = (query: ListQuery) => {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      search.set(key, String(value))
    }
  }

  return search.size === 0 ? '' : `?${search.toString()}`
}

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
    visitor.jar.fetch(
      new URL(`/api/v1/study/paths/${fixture.pathId}/oral${path}`, api.baseUrl),
      init,
    )

  const mark = (questionId: string) => send(`/favorites/${questionId}`, { method: 'PUT' })

  const unmark = (questionId: string) => send(`/favorites/${questionId}`, { method: 'DELETE' })

  const saveNote = (questionId: string, text: string) =>
    send(`/notes/${questionId}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    })

  const clearNote = (questionId: string) => send(`/notes/${questionId}`, { method: 'DELETE' })

  const favorites = async (query: ListQuery = {}) =>
    Schema.decodeUnknownSync(pageOf(OralFavoriteQuestionItem))(
      await (await send(`/favorite-questions${listQuery(query)}`)).json(),
    )

  const notes = async (query: ListQuery = {}) =>
    Schema.decodeUnknownSync(pageOf(OralQuestionNoteItem))(
      await (await send(`/question-notes${listQuery(query)}`)).json(),
    )

  return { fixture, send, mark, unmark, saveNote, clearNote, favorites, notes }
}

describe('the oral favourites list', () => {
  test('lists favourites newest first with their text, category and whether they have a note, filtered by category', async () => {
    const learner = await oralLearner()
    const firstCategory = await addFixtureOralCategory('Prawo budowlane')
    const secondCategory = await addFixtureOralCategory('Wiedza techniczna')
    const first = await addFixtureOralQuestion(learner.fixture.pathId, firstCategory, 1)
    const second = await addFixtureOralQuestion(learner.fixture.pathId, secondCategory, 1)

    await learner.mark(first.id)
    await learner.mark(second.id)
    await learner.saveNote(first.id, 'Notatka')

    expect((await learner.favorites()).data).toMatchObject([
      {
        questionId: second.id,
        body: { content: { version: 1, doc: { type: 'doc' } } },
        category: { id: secondCategory, name: 'Wiedza techniczna' },
        hasNote: false,
      },
      {
        questionId: first.id,
        category: { id: firstCategory, name: 'Prawo budowlane' },
        hasNote: true,
      },
    ])

    const filtered = await learner.favorites({ categoryId: firstCategory })

    expect(filtered.data.map(({ questionId }) => questionId)).toEqual([first.id])
  })

  test('favourites come in cursor pages and unmarked or withdrawn ones leave the list', async () => {
    const learner = await oralLearner()
    const categoryId = await addFixtureOralCategory()
    const questions = []

    for (let position = 1; position <= 4; position++) {
      const question = await addFixtureOralQuestion(learner.fixture.pathId, categoryId, position)
      questions.push(question)
      await learner.mark(question.id)
    }

    const [kept, alsoKept, unmarked, withdrawn] = questions

    await learner.unmark(unmarked!.id)
    await withdrawFixtureOralRevision(withdrawn!.revisionId)

    const firstPage = await learner.favorites({ limit: 1 })
    const secondPage = await learner.favorites({ limit: 1, cursor: firstPage.meta.nextCursor })

    expect(firstPage.meta.hasMore).toBe(true)
    expect(secondPage.meta.hasMore).toBe(false)
    expect([...firstPage.data, ...secondPage.data].map(({ questionId }) => questionId)).toEqual([
      alsoKept!.id,
      kept!.id,
    ])
  })
})

describe('the oral notes list', () => {
  test('lists notes last edited first with the category and favourite mark, filtered by category', async () => {
    const learner = await oralLearner()
    const firstCategory = await addFixtureOralCategory()
    const secondCategory = await addFixtureOralCategory()
    const first = await addFixtureOralQuestion(learner.fixture.pathId, firstCategory, 1)
    const second = await addFixtureOralQuestion(learner.fixture.pathId, secondCategory, 1)

    await learner.saveNote(first.id, 'Pierwsza notatka')
    await learner.saveNote(second.id, 'Druga notatka')
    await learner.mark(first.id)

    expect((await learner.notes()).data).toMatchObject([
      {
        questionId: second.id,
        category: { id: secondCategory },
        isFavorite: false,
        note: { text: 'Druga notatka', refersToEarlierWording: false },
      },
      { questionId: first.id, isFavorite: true, note: { text: 'Pierwsza notatka' } },
    ])

    const filtered = await learner.notes({ categoryId: firstCategory })

    expect(filtered.data.map(({ questionId }) => questionId)).toEqual([first.id])
  })

  test('edited notes move to the top, cleared notes leave the list and withdrawn questions keep theirs, in cursor pages', async () => {
    const learner = await oralLearner()
    const categoryId = await addFixtureOralCategory()
    const questions = []

    for (let position = 1; position <= 4; position++) {
      const question = await addFixtureOralQuestion(learner.fixture.pathId, categoryId, position)
      questions.push(question)
      await learner.saveNote(question.id, `Notatka ${position}`)
    }

    const [edited, kept, cleared, withdrawn] = questions

    await learner.saveNote(edited!.id, 'Po zmianie')
    await learner.clearNote(cleared!.id)
    await withdrawFixtureOralRevision(withdrawn!.revisionId)

    const firstPage = await learner.notes({ limit: 2 })
    const secondPage = await learner.notes({ limit: 2, cursor: firstPage.meta.nextCursor })

    expect(firstPage.meta.hasMore).toBe(true)
    expect(secondPage.meta.hasMore).toBe(false)
    expect([...firstPage.data, ...secondPage.data]).toMatchObject([
      { questionId: edited!.id, isWithdrawn: false, note: { text: 'Po zmianie' } },
      { questionId: withdrawn!.id, isWithdrawn: true, note: { text: 'Notatka 4' } },
      { questionId: kept!.id, isWithdrawn: false, note: { text: 'Notatka 2' } },
    ])
  })

  test('an unassigned path refuses both oral lists', async () => {
    const owner = await oralLearner()
    const stranger = await loginForPreparation(api)

    for (const list of ['favorite-questions', 'question-notes']) {
      const refused = await stranger.jar.fetch(
        new URL(`/api/v1/study/paths/${owner.fixture.pathId}/oral/${list}`, api.baseUrl),
      )

      expect(refused.status).toBe(403)
    }
  })
})
