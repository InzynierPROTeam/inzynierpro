import { XpHistoryResponse } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { quizCheckXpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { Schema } from 'effect'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  awardFixtureXp,
  createFixtureExamSession,
} from '~backend/testing/legacy/LearningXpFixtures.js'
import { loginForPreparation } from '~backend/testing/legacy/Preparation.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const historyOf = async (visitor: TestVisitor, query = '') => {
  const response = await visitor.jar.fetch(
    new URL(`/api/v1/learning-xp/history${query}`, api.baseUrl),
  )

  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(Schema.toCodecJson(XpHistoryResponse))(await response.json())
}

test('the XP history sums each reason per Warsaw day, newest first, in cursor pages', async () => {
  const visitor = await loginForPreparation(api)
  const userId = Schema.decodeSync(UserId)(visitor.userId)
  const examSessionId = await createFixtureExamSession()

  await awardFixtureXp([
    { userId, examSessionId, amount: 2, awardedAt: '2026-11-10T08:00:00.000Z' },
    { userId, examSessionId, amount: 3, awardedAt: '2026-11-10T22:30:00.000Z' },
    { userId, examSessionId, amount: 1, awardedAt: '2026-11-10T23:30:00.000Z' },
    {
      reason: quizCheckXpReason,
      userId,
      examSessionId,
      amount: 2,
      awardedAt: '2026-11-11T09:00:00.000Z',
    },
  ])

  const firstPage = await historyOf(visitor, '?limit=2')

  expect(firstPage.data).toEqual([
    {
      reason: 'quiz_check',
      badgeCode: null,
      xp: 2,
      awardCount: 1,
      lastAwardedAt: '2026-11-11T09:00:00.000Z',
    },
    {
      reason: 'written_answer',
      badgeCode: null,
      xp: 1,
      awardCount: 1,
      lastAwardedAt: '2026-11-10T23:30:00.000Z',
    },
  ])
  expect(firstPage.meta.hasMore).toBe(true)

  const secondPage = await historyOf(visitor, `?limit=2&cursor=${firstPage.meta.nextCursor}`)

  expect(secondPage).toEqual({
    data: [
      {
        reason: 'written_answer',
        badgeCode: null,
        xp: 5,
        awardCount: 2,
        lastAwardedAt: '2026-11-10T22:30:00.000Z',
      },
    ],
    meta: { hasMore: false },
  })
})

test('a learner without XP has an empty history', async () => {
  const visitor = await loginForPreparation(api)

  expect(await historyOf(visitor)).toEqual({ data: [], meta: { hasMore: false } })
})
