import { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { DateTime } from 'effect'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import {
  constructionKind,
  createMockExamFixture,
  mockExamPathConfiguration,
  resolveFixturePath,
} from '~backend/testing/legacy/MockExamFixtures.js'
import { decodeResponse, mockExamLearner } from '~backend/testing/legacy/MockExamLearner.js'

const examPath = mockExamPathConfiguration('60000000-0000-7000-8000-000000000010', constructionKind)
let api: TestApi
let lateApi: TestApi

beforeAll(async () => {
  ;[api, lateApi] = await Promise.all([
    startTestApi(),
    startTestApi({ now: DateTime.add(catalogueTestTime, { minutes: 11 }) }),
  ])
})

afterAll(() => Promise.all([api.close(), lateApi.close()]))

const learnerWithExam = async () => {
  const pathId = await resolveFixturePath(examPath)
  await createMockExamFixture(pathId, [{ questionCount: 2, eligibleQuestions: 2 }], 1)

  return mockExamLearner(api, examPath)
}

it('returns null before the first attempt', async () => {
  const learner = await learnerWithExam()

  expect(await learner.latestAttempt()).toBeNull()
})

it('returns the newest attempt with its clock, sections and question states', async () => {
  const learner = await learnerWithExam()
  const first = await learner.started()

  expect(await learner.latestAttempt()).toStrictEqual(first)

  await learner.request(`/attempts/${first.id}/abandon`, 'POST')
  const second = await learner.started()
  const latest = await learner.latestAttempt()

  expect(latest).toMatchObject({ id: second.id, status: 'in-progress' })
  expect(latest?.deadline).toBe(second.deadline)
  expect(latest?.questions).toStrictEqual(second.questions)
})

it('returns the same attempt as reading it by id', async () => {
  const learner = await learnerWithExam()
  const attempt = await decodeResponse(MockExamAttempt)(await learner.start())

  expect(await learner.latestAttempt()).toStrictEqual(await learner.attempt(attempt.id))
})

it('refuses a learner without written access', async () => {
  const learner = await mockExamLearner(api, examPath, 'oral')

  expect((await learner.request('/latest-attempt')).status).toBe(403)
})

it('finishes an expired attempt before returning it', async () => {
  const learner = await learnerWithExam()
  const attempt = await learner.started()

  expect(await learner.on(lateApi).latestAttempt()).toMatchObject({
    id: attempt.id,
    status: 'finished',
    endReason: 'time-expired',
  })
})

it("never returns another learner's attempt", async () => {
  const owner = await learnerWithExam()
  await owner.started()
  const other = await mockExamLearner(api, examPath)

  expect(await other.latestAttempt()).toBeNull()
})
