import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  FavoriteQuestionItem,
  QuestionNoteItem,
} from '@inzpro/api-contracts/modules/written-study/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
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

const listQuery = (query: {
  documentId?: string
  cursor?: string | null | undefined
  limit?: number
}) => {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      search.set(key, String(value))
    }
  }

  return search.size === 0 ? '' : `?${search.toString()}`
}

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

  const unmark = (questionId: string) => send(`/favorites/${questionId}`, { method: 'DELETE' })

  const saveNote = (questionId: string, text: string) =>
    send(`/notes/${questionId}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    })

  const clearNote = (questionId: string) => send(`/notes/${questionId}`, { method: 'DELETE' })

  const favorites = async (query: Parameters<typeof listQuery>[0] = {}) =>
    Schema.decodeUnknownSync(pageOf(FavoriteQuestionItem))(
      await (await send(`/favorite-questions${listQuery(query)}`)).json(),
    )

  const notes = async (query: Parameters<typeof listQuery>[0] = {}) =>
    Schema.decodeUnknownSync(pageOf(QuestionNoteItem))(
      await (await send(`/question-notes${listQuery(query)}`)).json(),
    )

  return { fixture, other, visitor, send, mark, unmark, saveNote, clearNote, favorites, notes }
}

describe('the favourites list', () => {
  test('lists the path’s favourites newest first with their text, category and whether they have a note', async () => {
    const learner = await learnerOnTwoCategories()
    const first = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    const second = await addFixtureQuestion(learner.fixture.pathId, learner.other.documentId)

    await learner.mark(first.id)
    await learner.mark(second.id)
    await learner.saveNote(first.id, 'Notatka')

    expect(await learner.favorites()).toEqual({
      data: [
        {
          questionId: second.id,
          body: 'Test-only question',
          document: {
            id: learner.other.documentId,
            abbreviation: 'TEST',
            title: 'Test-only threshold document',
          },
          hasNote: false,
        },
        {
          questionId: first.id,
          body: 'Test-only question',
          document: {
            id: learner.fixture.documentId,
            abbreviation: 'TEST',
            title: 'Test-only threshold document',
          },
          hasNote: true,
        },
      ],
      meta: { hasMore: false, nextCursor: null },
    })
  })

  test('a category filter lists only that category’s favourites', async () => {
    const learner = await learnerOnTwoCategories()
    const inCategory = await addFixtureQuestion(learner.fixture.pathId, learner.other.documentId)
    const elsewhere = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)

    await learner.mark(inCategory.id)
    await learner.mark(elsewhere.id)

    const listed = await learner.favorites({ documentId: learner.other.documentId })

    expect(listed.data.map(({ questionId }) => questionId)).toEqual([inCategory.id])
  })

  test('favourites come in cursor pages', async () => {
    const learner = await learnerOnTwoCategories()
    const questions = []

    for (let index = 0; index < 3; index++) {
      const question = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
      questions.push(question)
      await learner.mark(question.id)
    }

    const firstPage = await learner.favorites({ limit: 2 })

    expect(firstPage.meta.hasMore).toBe(true)

    const secondPage = await learner.favorites({ limit: 2, cursor: firstPage.meta.nextCursor })

    expect(secondPage.meta.hasMore).toBe(false)
    expect([...firstPage.data, ...secondPage.data].map(({ questionId }) => questionId)).toEqual(
      questions.toReversed().map(({ id }) => id),
    )
  })

  test('an unmarked or withdrawn favourite leaves the list', async () => {
    const learner = await learnerOnTwoCategories()
    const kept = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    const unmarked = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    const withdrawn = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)

    for (const question of [kept, unmarked, withdrawn]) {
      await learner.mark(question.id)
    }

    await learner.unmark(unmarked.id)
    await withdrawFixtureRevision(withdrawn.revisionId)

    expect((await learner.favorites()).data.map(({ questionId }) => questionId)).toEqual([kept.id])
  })

  test('another account’s favourites and an unassigned path stay hidden', async () => {
    const owner = await learnerOnTwoCategories()
    const question = await addFixtureQuestion(owner.fixture.pathId, owner.fixture.documentId)

    await owner.mark(question.id)

    const learner = await learnerOnTwoCategories()

    expect((await learner.favorites()).data).toEqual([])

    const stranger = await loginForPreparation(api)

    const refused = await stranger.jar.fetch(studyUrl(owner.fixture.pathId, '/favorite-questions'))

    expect(refused.status).toBe(403)
  })

  test('a malformed cursor is refused', async () => {
    const learner = await learnerOnTwoCategories()

    const refused = await learner.send('/favorite-questions?cursor=not-a-cursor')

    expect(refused.status).toBe(400)
  })
})

describe('the notes list', () => {
  test('lists notes with their question, category, favourite mark and text, last edited first', async () => {
    const learner = await learnerOnTwoCategories()
    const first = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    const second = await addFixtureQuestion(learner.fixture.pathId, learner.other.documentId)

    await learner.saveNote(first.id, 'Pierwsza notatka')
    await learner.saveNote(second.id, 'Druga notatka')
    await learner.mark(first.id)

    const listed = await learner.notes()

    expect(listed.meta.hasMore).toBe(false)
    expect(listed.data).toMatchObject([
      {
        questionId: second.id,
        body: 'Test-only question',
        document: { id: learner.other.documentId },
        isWithdrawn: false,
        isFavorite: false,
        note: { text: 'Druga notatka', refersToEarlierWording: false },
      },
      {
        questionId: first.id,
        document: { id: learner.fixture.documentId },
        isFavorite: true,
        note: { text: 'Pierwsza notatka' },
      },
    ])
  })

  test('a category filter lists only that category’s notes', async () => {
    const learner = await learnerOnTwoCategories()
    const inCategory = await addFixtureQuestion(learner.fixture.pathId, learner.other.documentId)
    const elsewhere = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)

    await learner.saveNote(inCategory.id, 'W kategorii')
    await learner.saveNote(elsewhere.id, 'Poza kategorią')

    const listed = await learner.notes({ documentId: learner.other.documentId })

    expect(listed.data.map(({ questionId }) => questionId)).toEqual([inCategory.id])
  })

  test('notes come in cursor pages', async () => {
    const learner = await learnerOnTwoCategories()
    const questions = []

    for (let index = 0; index < 3; index++) {
      const question = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
      questions.push(question)
      await learner.saveNote(question.id, `Notatka ${index + 1}`)
    }

    const firstPage = await learner.notes({ limit: 2 })
    const secondPage = await learner.notes({ limit: 2, cursor: firstPage.meta.nextCursor })

    expect(firstPage.meta.hasMore).toBe(true)
    expect(secondPage.meta.hasMore).toBe(false)
    expect([...firstPage.data, ...secondPage.data].map(({ note }) => note.text)).toEqual([
      'Notatka 3',
      'Notatka 2',
      'Notatka 1',
    ])
  })

  test('an edited note moves to the top with its new text and a cleared note leaves the list', async () => {
    const learner = await learnerOnTwoCategories()
    const edited = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
    const cleared = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)

    await learner.saveNote(edited.id, 'Przed zmianą')
    await learner.saveNote(cleared.id, 'Do usunięcia')
    await learner.saveNote(edited.id, 'Po zmianie')
    await learner.clearNote(cleared.id)

    expect((await learner.notes()).data).toMatchObject([
      { questionId: edited.id, note: { text: 'Po zmianie' } },
    ])
  })

  test('a note on a withdrawn question stays listed as withdrawn until it is cleared', async () => {
    const learner = await learnerOnTwoCategories()
    const question = await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)

    await learner.saveNote(question.id, 'Notatka')
    await withdrawFixtureRevision(question.revisionId)

    expect((await learner.notes()).data).toMatchObject([
      { questionId: question.id, isWithdrawn: true, note: { text: 'Notatka' } },
    ])

    expect((await learner.clearNote(question.id)).status).toBe(200)
    expect((await learner.notes()).data).toEqual([])
  })

  test('an unassigned path refuses the notes list', async () => {
    const owner = await learnerOnTwoCategories()
    const stranger: TestVisitor = await loginForPreparation(api)

    const refused = await stranger.jar.fetch(studyUrl(owner.fixture.pathId, '/question-notes'))

    expect(refused.status).toBe(403)
  })
})
