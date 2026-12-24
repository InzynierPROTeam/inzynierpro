import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { Effect, Layer, Schema } from 'effect'
import { SqlError } from 'effect/sql'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { Transaction } from '~backend/database/Transaction.js'
import { QuestionNotOnPath } from '~backend/modules/learning/public.js'
import { PersonalQuestionRepository as OralPersonalQuestionRepository } from '~backend/modules/oral-study/application/ports/PersonalQuestionRepository.js'
import * as SqlOralPersonalQuestionRepository from '~backend/modules/oral-study/infrastructure/persistence/SqlPersonalQuestionRepository.js'
import { PersonalQuestionRepository } from '~backend/modules/written-study/application/ports/PersonalQuestionRepository.js'
import * as SqlPersonalQuestionRepository from '~backend/modules/written-study/infrastructure/persistence/SqlPersonalQuestionRepository.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureOralCategory,
  addFixtureOralQuestion,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import { addFixtureQuestion } from '~backend/testing/legacy/WrittenLearningFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const transactionLayer = Layer.mergeAll(
  Transaction.layer,
  SqlPersonalQuestionRepository.layer,
  SqlOralPersonalQuestionRepository.layer,
).pipe(Layer.provide(testDatabaseLayer))

const errors = [
  { name: 'business', error: new QuestionNotOnPath() },
  {
    name: 'SQL',
    error: new SqlError.SqlError({
      reason: new SqlError.ConnectionError({ cause: new Error('Failure in the operation') }),
    }),
  },
]

const configuredLearner = async () => {
  const visitor = await loginForPreparation(api)
  const fixture = await createStudyFixture(studySessionSpecialization)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  return { visitor, fixture }
}

test.each(errors)(
  'a written transaction rolls back and preserves the original $name error',
  async ({ error }) => {
    const { visitor, fixture } = await configuredLearner()
    const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)

    const write = PersonalQuestionRepository.use(personalQuestionRepository =>
      personalQuestionRepository.markFavorite(visitor.userId, question.id),
    )

    const failed = await Effect.runPromise(
      Transaction.use(transaction =>
        transaction.run(write.pipe(Effect.andThen(Effect.fail(error)))),
      ).pipe(
        Effect.match({ onFailure: failure => failure, onSuccess: () => null }),
        Effect.provide(transactionLayer),
        Effect.scoped,
      ),
    )

    expect(failed).toBe(error)
    expect(
      await (
        await learningRequest(api, visitor, `/paths/${fixture.pathId}/favorites-preview`)
      ).json(),
    ).toMatchObject({ favoriteQuestionCount: 0 })

    await Effect.runPromise(
      Transaction.use(transaction => transaction.run(write)).pipe(
        Effect.provide(transactionLayer),
        Effect.scoped,
      ),
    )

    expect(
      await (
        await learningRequest(api, visitor, `/paths/${fixture.pathId}/favorites-preview`)
      ).json(),
    ).toMatchObject({ favoriteQuestionCount: 1 })
  },
)

test.each(errors)(
  'an oral transaction rolls back and preserves the original $name error',
  async ({ error }) => {
    const { visitor, fixture } = await configuredLearner()
    const categoryId = await addFixtureOralCategory()
    const question = await addFixtureOralQuestion(fixture.pathId, categoryId, 1)

    const write = OralPersonalQuestionRepository.use(oralPersonalQuestionRepository =>
      oralPersonalQuestionRepository.markFavorite(visitor.userId, question.id),
    )

    const failed = await Effect.runPromise(
      Transaction.use(transaction =>
        transaction.run(write.pipe(Effect.andThen(Effect.fail(error)))),
      ).pipe(
        Effect.match({ onFailure: failure => failure, onSuccess: () => null }),
        Effect.provide(transactionLayer),
        Effect.scoped,
      ),
    )

    expect(failed).toBe(error)
    expect(
      await (
        await learningRequest(api, visitor, `/paths/${fixture.pathId}/oral/favorites-preview`)
      ).json(),
    ).toMatchObject({ favoriteQuestionCount: 0 })

    await Effect.runPromise(
      Transaction.use(transaction => transaction.run(write)).pipe(
        Effect.provide(transactionLayer),
        Effect.scoped,
      ),
    )

    expect(
      await (
        await learningRequest(api, visitor, `/paths/${fixture.pathId}/oral/favorites-preview`)
      ).json(),
    ).toMatchObject({ favoriteQuestionCount: 1 })
  },
)
