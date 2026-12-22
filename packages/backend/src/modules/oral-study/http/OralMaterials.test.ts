import {
  OralMaterialsResponse,
  type OralQuestionCategory,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { maximumPageLimit } from '@inzpro/domain/common/pagination'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Schema } from 'effect'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureOralCategory,
  addFixtureOralQuestion,
  assignFixtureOralQuestion,
  publishFixtureOralRevision,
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

const learnerOnPath = async (
  specializationId?: string,
  accessScope: typeof CompleteOnboardingPayload.Encoded.accessScope = 'both',
) => {
  const visitor = await loginForPreparation(api)
  const { pathId, config } = await createStudyFixture(specializationId)

  await learningRequest(api, visitor, '/onboarding', {
    ...Schema.encodeSync(CompleteOnboardingPayload)(config),
    accessScope,
  })

  const request = (path: string) => learningRequest(api, visitor, path)

  const page = async (query: string) => {
    const response = await request(`/paths/${pathId}/oral?${query}`)
    expect(response.status).toBe(200)

    const { data, meta } = Schema.decodeUnknownSync(Schema.toCodecJson(OralMaterialsResponse))(
      await response.json(),
    )

    return { data, hasMore: meta.hasMore, nextCursor: meta.nextCursor ?? '' }
  }

  const categories = async () => {
    const found: Array<OralQuestionCategory> = []
    let cursor = ''
    let hasMore = true

    while (hasMore) {
      const next = await page(
        `limit=${maximumPageLimit}${cursor === '' ? '' : `&cursor=${encodeURIComponent(cursor)}`}`,
      )

      found.push(...next.data)
      cursor = next.nextCursor
      hasMore = next.hasMore
    }

    return found
  }

  return { pathId, request, page, categories }
}

const categoryOf = (categories: ReadonlyArray<OralQuestionCategory>, id: OralQuestionCategoryId) =>
  categories.find(category => category.id === id)

test('oral categories count the published, current questions assigned to the path', async () => {
  const learner = await learnerOnPath()
  const other = await learnerOnPath(studySessionSpecialization)
  const shared = await addFixtureOralCategory('Prawo budowlane w praktyce')
  const elsewhere = await addFixtureOralCategory('Kategoria innej ścieżki')

  await addFixtureOralQuestion(learner.pathId, shared, 1)
  await addFixtureOralQuestion(learner.pathId, shared, 2)
  await addFixtureOralQuestion(learner.pathId, shared, 3, false)
  const withdrawn = await addFixtureOralQuestion(learner.pathId, shared, 4)
  await withdrawFixtureOralRevision(withdrawn.revisionId)
  const assignedLater = await addFixtureOralQuestion(other.pathId, shared, 5)
  await assignFixtureOralQuestion(learner.pathId, assignedLater)
  await addFixtureOralQuestion(other.pathId, elsewhere, 1)

  const categories = await learner.categories()

  expect(categoryOf(categories, shared)).toEqual({
    id: shared,
    name: 'Prawo budowlane w praktyce',
    availableQuestionCount: 3,
    completedQuestionCount: 0,
  })
  expect(categoryOf(categories, elsewhere)).toBeUndefined()
  expect(categoryOf(await other.categories(), shared)?.availableQuestionCount).toBe(1)
})

test('a newer revision replaces the withdrawn one in the category count', async () => {
  const learner = await learnerOnPath()
  const category = await addFixtureOralCategory()
  const question = await addFixtureOralQuestion(learner.pathId, category, 1)

  await withdrawFixtureOralRevision(question.revisionId)
  expect(categoryOf(await learner.categories(), category)).toBeUndefined()

  await publishFixtureOralRevision(question.id)
  expect(categoryOf(await learner.categories(), category)?.availableQuestionCount).toBe(1)
})

test('oral categories follow their position on the path across cursor pages', async () => {
  const learner = await learnerOnPath()
  const later = await addFixtureOralCategory('Później')
  const earlier = await addFixtureOralCategory('Wcześniej')
  await addFixtureOralQuestion(learner.pathId, earlier, 1)
  await addFixtureOralQuestion(learner.pathId, later, 1)

  const ids = (await learner.categories()).map(category => category.id)

  expect(ids.indexOf(earlier)).toBeGreaterThanOrEqual(0)
  expect(ids.indexOf(earlier)).toBeLessThan(ids.indexOf(later))

  const firstPage = await learner.page('limit=1')

  const secondPage = await learner.page(
    `limit=1&cursor=${encodeURIComponent(firstPage.nextCursor)}`,
  )

  expect(firstPage.hasMore).toBe(true)
  expect(secondPage.data[0]?.id).toBe(ids[1])
})

test('each path keeps its own order of the same oral categories', async () => {
  const learner = await learnerOnPath()
  const other = await learnerOnPath(studySessionSpecialization)
  const first = await addFixtureOralCategory('Najpierw na pierwszej ścieżce')
  const second = await addFixtureOralCategory('Najpierw na drugiej ścieżce')
  await addFixtureOralQuestion(learner.pathId, first, 1)
  await addFixtureOralQuestion(learner.pathId, second, 1)
  await addFixtureOralQuestion(other.pathId, second, 2)
  await addFixtureOralQuestion(other.pathId, first, 2)

  const order = (categories: ReadonlyArray<OralQuestionCategory>) =>
    categories.flatMap(({ id }) => (id === first || id === second ? [id] : []))

  expect(order(await learner.categories())).toEqual([first, second])
  expect(order(await other.categories())).toEqual([second, first])
})

test('learners with only written access cannot read oral categories', async () => {
  const learner = await learnerOnPath(undefined, 'written')

  expect((await learner.request(`/paths/${learner.pathId}/oral`)).status).toBe(403)
})

test('one oral category of the path is read with its progress, and another path’s is not found', async () => {
  const learner = await learnerOnPath()
  const other = await learnerOnPath(studySessionSpecialization)
  const onPath = await addFixtureOralCategory('Prawo budowlane w praktyce')
  const elsewhere = await addFixtureOralCategory('Kategoria innej ścieżki')

  await addFixtureOralQuestion(learner.pathId, onPath, 1)
  await addFixtureOralQuestion(learner.pathId, onPath, 2)
  await addFixtureOralQuestion(other.pathId, elsewhere, 1)

  const found = await learner.request(`/paths/${learner.pathId}/oral/categories/${onPath}`)

  expect(found.status).toBe(200)
  expect(await found.json()).toEqual({
    category: {
      id: onPath,
      name: 'Prawo budowlane w praktyce',
      availableQuestionCount: 2,
      completedQuestionCount: 0,
    },
  })

  const missing = await learner.request(`/paths/${learner.pathId}/oral/categories/${elsewhere}`)

  expect(missing.status).toBe(404)
  expect(await missing.json()).toMatchObject({ type: 'oral_category_not_found' })
})
