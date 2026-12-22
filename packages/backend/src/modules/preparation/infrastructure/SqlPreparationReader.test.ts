import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Option, Schema } from 'effect'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { PreparationReader } from '~backend/modules/preparation/application/PreparationReader.js'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const everyLearner = 100_000

const onboardedLearnerId = async (fixture: Awaited<ReturnType<typeof createStudyFixture>>) => {
  const visitor = await loginForPreparation(api)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  return user.id
}

const activeLearnerIds = async (
  fixture: Awaited<ReturnType<typeof createStudyFixture>>,
  after: Option.Option<UserId>,
) => {
  const learners = await runFixture(
    PreparationReader.use(reader => reader.activeLearners(fixture.pathId, after, everyLearner)),
  )

  return learners.map(learner => learner.userId)
}

test('active learners of a path continue after the last one already read', async () => {
  const fixture = await createStudyFixture()

  const [first, second] = [
    await onboardedLearnerId(fixture),
    await onboardedLearnerId(fixture),
  ].toSorted()

  const rest = await activeLearnerIds(fixture, Option.some(first!))

  expect(rest).toContain(second)
  expect(rest.every(userId => userId > first!)).toBe(true)
})
