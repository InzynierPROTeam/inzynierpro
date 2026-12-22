import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  SessionQuestion,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Exit, Layer, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { adapters, applicationServices } from '~backend/layers.js'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'
import { submitAnswer } from '~backend/modules/written-study/application/SubmitAnswerCommand.js'
import * as StudyRepositoryPostgres from '~backend/modules/written-study/infrastructure/SqlStudyRepository.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import {
  addFixtureQuestion,
  writtenQuestionStatistics,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const failingCoverageLayer = Layer.effect(
  StudyRepository,
  Effect.gen(function* () {
    const studyRepository = yield* StudyRepository

    const missingRevision = yield* Schema.decodeEffect(QuestionRevisionId)(
      SecureRandom.uuidV7Unsafe(),
    )

    return StudyRepository.of({
      ...studyRepository,
      recordCoverage: (userId, pathId, questionId, _revisionId, round) =>
        studyRepository.recordCoverage(userId, pathId, questionId, missingRevision, round),
    })
  }),
).pipe(Layer.provide(StudyRepositoryPostgres.layer))

const commandLayer = applicationServices.pipe(
  Layer.provideMerge(Layer.merge(adapters, failingCoverageLayer)),
  Layer.provideMerge(testDatabaseLayer),
)

test('a failure inside the answer transaction keeps no answer or progress, and a retry succeeds', async () => {
  const visitor = await loginForPreparation(api)
  const fixture = await createStudyFixture(studySessionSpecialization)
  await addFixtureQuestion(fixture.pathId, fixture.documentId)
  await addFixtureQuestion(fixture.pathId, fixture.documentId)
  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const request = <Body>(path: string, body?: Body) =>
    learningRequest(api, visitor, `/paths/${fixture.pathId}${path}`, body)

  const session = Schema.decodeUnknownSync(StudySession)(
    await (
      await request('/sessions', {
        documentId: fixture.documentId,
        questionCount: 2,
        questionSelection: 'uncovered',
      })
    ).json(),
  )

  const readQuestion = async () =>
    Schema.decodeUnknownSync(SessionQuestion)(
      await (await request(`/sessions/${session.id}/questions/1`)).json(),
    )

  const question = await readQuestion()
  const answer = question.answers[0]!

  const exit = await Effect.runPromiseExit(
    submitAnswer(
      visitor.userId,
      fixture.pathId,
      session.id,
      question.position,
      question.questionRevisionId,
      answer.id,
    ).pipe(Effect.provide(commandLayer), Effect.scoped),
  )

  expect(Exit.isFailure(exit)).toBe(true)
  expect(JSON.stringify(exit)).toContain('InfrastructureError')
  expect((await readQuestion()).answer).toBeNull()
  expect(await writtenQuestionStatistics(question.questionRevisionId)).toEqual([])
  expect(
    await (await visitor.jar.fetch(new URL('/api/v1/learning-xp', api.baseUrl))).json(),
  ).toEqual({ total: 0, badges: [] })
  expect(
    Schema.decodeUnknownSync(StudySession)(await (await request(`/sessions/${session.id}`)).json())
      .progress,
  ).toMatchObject({ answered: 0, currentQuestion: 1 })
  expect(await (await request(`/documents/${fixture.documentId}`)).json()).toMatchObject({
    document: { completedQuestionCount: 0 },
  })

  const retried = await request(`/sessions/${session.id}/questions/1/answer`, {
    questionRevisionId: question.questionRevisionId,
    answerId: answer.id,
  })

  expect(retried.status).toBe(200)
  expect(
    Schema.decodeUnknownSync(StudySession)(await (await request(`/sessions/${session.id}`)).json())
      .progress.answered,
  ).toBe(1)
  expect(await writtenQuestionStatistics(question.questionRevisionId)).toMatchObject([
    { answerCount: 1 },
  ])
})
