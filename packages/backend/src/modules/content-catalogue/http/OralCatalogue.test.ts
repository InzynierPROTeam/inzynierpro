import { KnowledgeCheckCatalogueResponse } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import {
  OralCategoriesResponse,
  OralChambersResponse,
  OralQuestionCatalogueResponse,
} from '@inzpro/api-contracts/modules/oral-content/responses'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureKnowledgeCheck,
  addFixtureOralCategory,
  addFixtureOralQuestion,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import { decodeBody, staffAccount } from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi
let editor: Awaited<ReturnType<typeof staffAccount>>

beforeAll(async () => {
  api = await startTestApi()
  editor = await staffAccount(api)
})

afterAll(() => api.close())

const read = (path: string, query: Record<string, string>) =>
  editor.jar.fetch(
    new URL(`/api/v1/admin/${path}?${new URLSearchParams(query).toString()}`, api.baseUrl),
  )

const questions = (query: Record<string, string>) =>
  read('oral-questions', query).then(decodeBody(OralQuestionCatalogueResponse))

const categories = (query: Record<string, string>) =>
  read('content/oral-categories', query).then(decodeBody(OralCategoriesResponse))

const chambers = (query: Record<string, string>) =>
  read('content/oral-chambers', query).then(decodeBody(OralChambersResponse))

const categoryWithQuestion = async (name: string) => {
  const { pathId } = await createStudyFixture()
  const categoryId = await addFixtureOralCategory(name)
  const question = await addFixtureOralQuestion(pathId, categoryId, 1)

  return { pathId, categoryId, question }
}

describe('oral catalogue filters', () => {
  test('questions are narrowed by category and searched by wording or identifier', async () => {
    const marker = SecureRandom.uuidV7Unsafe()
    const first = await categoryWithQuestion(`Test-only ${marker} first`)
    await categoryWithQuestion(`Test-only ${marker} second`)

    const ids = async (query: Record<string, string>) =>
      (await questions(query)).data.map(row => row.questionId)

    const { categoryId } = first

    expect(await ids({ categoryId })).toEqual([first.question.id])
    expect(await ids({ categoryId, search: 'TEST-ONLY ORAL QUESTION' })).toEqual([
      first.question.id,
    ])
    expect(await ids({ search: first.question.id.toUpperCase() })).toEqual([first.question.id])
    expect(await ids({ categoryId, search: 'no-such-question' })).toEqual([])
  })

  test('categories are found by name or identifier, ordered by name, with their paths', async () => {
    const marker = SecureRandom.uuidV7Unsafe()
    const later = await categoryWithQuestion(`Test-only ${marker} b`)
    const earlier = await categoryWithQuestion(`Test-only ${marker} a`)

    const found = await categories({ search: marker.toUpperCase() })

    expect(found.meta.total).toBe(2)
    expect(found.data.map(category => category.id)).toEqual([earlier.categoryId, later.categoryId])
    expect(found.data.map(category => category.paths.map(path => path.id))).toEqual([
      [earlier.pathId],
      [later.pathId],
    ])
    expect((await categories({ id: later.categoryId })).data.map(category => category.id)).toEqual([
      later.categoryId,
    ])
    expect((await categories({ search: `no-such-${marker}` })).meta.total).toBe(0)
  })

  test('chambers are found by name or identifier', async () => {
    const [chamber] = (await chambers({ limit: '1' })).data

    expect((await chambers({ id: chamber!.id })).data).toEqual([chamber])
    expect((await chambers({ search: chamber!.name.toUpperCase() })).data).toContainEqual(chamber)
    expect((await chambers({ search: 'no-such-chamber' })).meta.total).toBe(0)
  })

  test('knowledge checks are narrowed by category', async () => {
    const marker = SecureRandom.uuidV7Unsafe()
    const first = await categoryWithQuestion(`Test-only ${marker} first`)
    const second = await categoryWithQuestion(`Test-only ${marker} second`)

    for (const { question } of [first, second]) {
      await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', [
        { text: 'Prawda', isCorrect: true },
        { text: 'Fałsz', isCorrect: false },
      ])
    }

    const found = await read('knowledge-checks', { categoryId: first.categoryId }).then(
      decodeBody(KnowledgeCheckCatalogueResponse),
    )

    expect(found.data.map(check => check.questionId)).toEqual([first.question.id])
  })
})
