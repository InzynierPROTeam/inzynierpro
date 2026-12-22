import {
  type LearningRewards,
  LearningXpResponse,
} from '@inzpro/api-contracts/modules/learning-xp/responses'
import { FinishMockExamAttemptResponse } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { NotificationsResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  DocumentsResponse,
  EndSessionResponse,
  SessionPreview,
  SessionQuestion,
  StudySession,
  SubmitSessionAnswerResponse,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SqlError } from 'effect/sql'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { Transaction } from '~backend/database/Transaction.js'
import { LearningRewardsService } from '~backend/modules/learning-xp/application/AwardXpService.js'
import { XpReader } from '~backend/modules/learning-xp/application/LearningXpReader.js'
import { LearningAchievement } from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import * as XpReaderPostgres from '~backend/modules/learning-xp/infrastructure/SqlLearningXpReader.js'
import * as XpRepositoryPostgres from '~backend/modules/learning-xp/infrastructure/SqlLearningXpRepository.js'
import { BadgeNotificationsService } from '~backend/modules/notifications/application/BadgeNotificationsService.js'
import * as NotificationsRepositoryPostgres from '~backend/modules/notifications/infrastructure/SqlNotificationsRepository.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  constructionKind,
  createMockExamFixture,
  mockExamPathConfiguration,
  resolveFixturePath,
} from '~backend/testing/legacy/MockExamFixtures.js'
import { mockExamLearner } from '~backend/testing/legacy/MockExamLearner.js'
import {
  learningRequest,
  loginForPreparation,
  smallPathConfiguration,
} from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  seededFixturePath,
  setFixtureDailyPlanTarget,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import { qualifyFixtureDay } from '~backend/testing/legacy/StreakFixtures.js'
import { addFixtureQuestion } from '~backend/testing/legacy/WrittenLearningFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const decode =
  <T, E>(schema: Schema.Codec<T, E>) =>
  async (response: Response) => {
    expect(response.status, await response.clone().text()).toBe(200)

    return Schema.decodeUnknownSync(schema)(await response.json())
  }

const learningXpOf = async (visitor: TestVisitor) =>
  decode(LearningXpResponse)(await visitor.jar.fetch(new URL('/api/v1/learning-xp', api.baseUrl)))

const badgeCodesOf = async (visitor: TestVisitor) =>
  (await learningXpOf(visitor)).badges.map(({ code }) => code).sort()

const notificationsOf = async (visitor: TestVisitor) =>
  decode(Schema.toCodecJson(NotificationsResponse))(
    await visitor.jar.fetch(new URL('/api/v1/notifications', api.baseUrl)),
  )

const grantedBadgeCodes = (rewards: ReadonlyArray<LearningRewards>) =>
  rewards.flatMap(({ badges }) => badges.map(({ code }) => code)).sort()

const writtenLearner = async <
  Fixture extends {
    readonly pathId: string
    readonly config: CompleteOnboardingPayload
  },
>(
  fixture: Fixture,
) => {
  const visitor = await loginForPreparation(api)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const request = <Body>(path: string, body?: Body) =>
    learningRequest(api, visitor, `/paths/${fixture.pathId}${path}`, body)

  const start = async (documentId: string) => {
    const offered = await decode(SessionPreview)(await request(`/preview?documentId=${documentId}`))

    return decode(StudySession)(
      await request('/sessions', {
        documentId,
        questionCount: offered.availableQuestionCount,
        questionSelection: offered.questionSelection,
      }),
    )
  }

  const answer = async (sessionId: string, position: number) => {
    const shown = await decode(SessionQuestion)(
      await request(`/sessions/${sessionId}/questions/${position}`),
    )

    return decode(SubmitSessionAnswerResponse)(
      await request(`/sessions/${sessionId}/questions/${position}/answer`, {
        questionRevisionId: shown.questionRevisionId,
        answerId: shown.answers[0]!.id,
      }),
    )
  }

  const end = async (sessionId: string) =>
    decode(EndSessionResponse)(await request(`/sessions/${sessionId}/end`, {}))

  const studyAllDocuments = async () => {
    const { data: documents } = await decode(Schema.toCodecJson(DocumentsResponse))(
      await request('/documents?limit=100'),
    )

    const answers: Array<SubmitSessionAnswerResponse> = []

    for (const document of documents.filter(
      ({ availableQuestionCount }) => availableQuestionCount > 0,
    )) {
      const session = await start(document.id)

      for (let position = 1; position <= session.progress.total; position++) {
        answers.push(await answer(session.id, position))
      }

      await end(session.id)
    }

    return answers
  }

  return { visitor, fixture, request, start, answer, end, studyAllDocuments }
}

const smallPathLearner = async () =>
  writtenLearner({
    ...(await seededFixturePath(smallPathConfiguration)),
    config: Schema.decodeSync(CompleteOnboardingPayload)(smallPathConfiguration),
  })

const examSessionTotal = (userId: string, examSessionId: string) =>
  Effect.runPromise(
    XpReader.use(reader =>
      reader.periodTotal(Schema.decodeSync(UserId)(userId), {
        kind: 'exam_session',
        key: Schema.decodeSync(ExamSessionId)(examSessionId),
      }),
    ).pipe(
      Effect.map(Option.map(({ total }) => total)),
      Effect.provide(XpReaderPostgres.layer.pipe(Layer.provide(testDatabaseLayer))),
      Effect.scoped,
    ),
  )

test('each completed written round earns its reward once and the first round earns its badges', async () => {
  const learner = await smallPathLearner()

  const firstRound = await learner.studyAllDocuments()
  const rewarded = firstRound.filter(({ rewards }) => rewards.roundReward !== null)

  expect(rewarded.map(({ rewards }) => rewards.roundReward)).toEqual([
    { part: 'written', xp: 1000 },
  ])
  expect(rewarded[0]!.rewards.badges.map(({ code }) => code).sort()).toEqual([
    'first_completed_topic',
    'first_written_round',
    'xp_1000',
    'xp_500',
  ])

  const secondRound = await learner.studyAllDocuments()

  expect(
    secondRound.flatMap(({ rewards }) =>
      rewards.roundReward === null ? [] : [rewards.roundReward],
    ),
  ).toEqual([{ part: 'written', xp: 1000 }])
  expect(grantedBadgeCodes(secondRound.map(({ rewards }) => rewards))).toEqual(['xp_2000'])

  const { total } = await learningXpOf(learner.visitor)

  expect(await badgeCodesOf(learner.visitor)).toEqual([
    'first_completed_topic',
    'first_daily_plan',
    'first_written_round',
    'first_written_session',
    'xp_1000',
    'xp_2000',
    'xp_500',
  ])
  expect(
    await examSessionTotal(learner.visitor.userId, smallPathConfiguration.examSessionId),
  ).toEqual(Option.some(total))
})

test('retrying the answer that completed a round reports no reward again', async () => {
  const learner = await smallPathLearner()

  const { data: documents } = await decode(Schema.toCodecJson(DocumentsResponse))(
    await learner.request('/documents?limit=100'),
  )

  const studied = documents.filter(({ availableQuestionCount }) => availableQuestionCount > 0)
  let last = { sessionId: '', position: 0 }

  for (const document of studied) {
    const session = await learner.start(document.id)

    for (let position = 1; position <= session.progress.total; position++) {
      await learner.answer(session.id, position)
      last = { sessionId: session.id, position }
    }
  }

  const retried = await learner.answer(last.sessionId, last.position)

  expect(retried.rewards).toEqual({ roundReward: null, badges: [] })
  expect(await badgeCodesOf(learner.visitor)).toEqual([
    'first_completed_topic',
    'first_daily_plan',
    'first_written_round',
    'xp_1000',
    'xp_500',
  ])
})

test('only the first session ended with an answer earns its badge, once under concurrent endings', async () => {
  const learner = await writtenLearner(await createStudyFixture(studySessionSpecialization))
  const other = await createStudyFixture(studySessionSpecialization)

  await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
  await addFixtureQuestion(other.pathId, other.documentId)
  await setFixtureDailyPlanTarget(api, learner.visitor, learner.fixture.pathId, 1)

  const empty = await learner.start(learner.fixture.documentId)

  expect((await learner.end(empty.id)).rewards).toEqual({ roundReward: null, badges: [] })

  const sessions = [
    await learner.start(learner.fixture.documentId),
    await learner.start(other.documentId),
  ]

  for (const session of sessions) {
    await learner.answer(session.id, 1)
  }

  const ended = await Promise.all(sessions.map(session => learner.end(session.id)))

  expect(grantedBadgeCodes(ended.map(({ rewards }) => rewards))).toEqual(['first_written_session'])
  expect(await badgeCodesOf(learner.visitor)).toEqual([
    'first_completed_topic',
    'first_daily_plan',
    'first_written_session',
  ])
})

test('an earned badge leaves one unread notification dated with the badge', async () => {
  const learner = await writtenLearner(await createStudyFixture(studySessionSpecialization))

  await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)

  for (let ending = 0; ending < 2; ending++) {
    const session = await learner.start(learner.fixture.documentId)
    await learner.answer(session.id, 1)
    await learner.end(session.id)
  }

  const badge = (await learningXpOf(learner.visitor)).badges.find(
    ({ code }) => code === 'first_written_session',
  )

  expect(
    (await notificationsOf(learner.visitor)).data.filter(
      item => item.kind === 'badge_earned' && item.badge.code === 'first_written_session',
    ),
  ).toEqual([
    {
      kind: 'badge_earned',
      id: expect.any(String),
      badge: { code: 'first_written_session' },
      createdAt: badge!.earnedAt,
      readAt: null,
    },
  ])
})

test('a badge and its notification are rolled back together', async () => {
  const learner = await writtenLearner(await createStudyFixture(studySessionSpecialization))

  const grant = LearningRewardsService.use(learningRewardsService =>
    learningRewardsService.grantLearningRewards(
      {
        userId: Schema.decodeSync(UserId)(learner.visitor.userId),
        pathId: learner.fixture.pathId,
        examSessionId: learner.fixture.config.examSessionId,
        at: catalogueTestTime,
      },
      [LearningAchievement.FinishedSession({ part: 'written', kind: 'study' })],
    ),
  )

  const grantInTransaction = (afterGrant: Effect.Effect<void, SqlError.SqlError>) =>
    Effect.runPromise(
      Transaction.use(transaction => transaction.run(grant.pipe(Effect.andThen(afterGrant)))).pipe(
        Effect.match({ onFailure: failure => failure, onSuccess: () => null }),
        Effect.provide(
          LearningRewardsService.layer.pipe(
            Layer.provide(
              BadgeNotificationsService.layer.pipe(
                Layer.provide(NotificationsRepositoryPostgres.layer),
              ),
            ),
            Layer.provideMerge(
              Layer.mergeAll(Transaction.layer, XpReaderPostgres.layer, XpRepositoryPostgres.layer),
            ),
            Layer.provide(testDatabaseLayer),
          ),
        ),
        Effect.scoped,
      ),
    )

  const failure = new SqlError.SqlError({
    reason: new SqlError.ConnectionError({ cause: new Error('Failure after the badge') }),
  })

  expect(await grantInTransaction(Effect.fail(failure))).toBe(failure)
  expect(await badgeCodesOf(learner.visitor)).toEqual([])
  expect((await notificationsOf(learner.visitor)).data).toEqual([])

  expect(await grantInTransaction(Effect.void)).toBeNull()
  expect(await badgeCodesOf(learner.visitor)).toEqual(['first_written_session'])
  expect(
    (await notificationsOf(learner.visitor)).data.flatMap(notification =>
      notification.kind === 'badge_earned' ? [notification.badge.code] : [],
    ),
  ).toEqual(['first_written_session'])
})

test('reaching a seven-day streak earns the streak badge with the answer that qualifies the day', async () => {
  const learner = await writtenLearner(await createStudyFixture(studySessionSpecialization))

  for (let index = 0; index < 5; index++) {
    await addFixtureQuestion(learner.fixture.pathId, learner.fixture.documentId)
  }

  await setFixtureDailyPlanTarget(api, learner.visitor, learner.fixture.pathId, 2)

  for (let days = 6; days >= 1; days--) {
    await qualifyFixtureDay(
      Schema.decodeSync(UserId)(learner.visitor.userId),
      DateTime.subtract(catalogueTestTime, { days }),
    )
  }

  const session = await learner.start(learner.fixture.documentId)
  const answers = []

  for (let position = 1; position <= 5; position++) {
    answers.push(await learner.answer(session.id, position))
  }

  expect(answers.map(({ rewards }) => rewards.badges)).toEqual([
    [],
    [{ code: 'first_daily_plan', xp: 25 }],
    [],
    [],
    [
      { code: 'streak_7', xp: 50 },
      { code: 'first_completed_topic', xp: 50 },
    ],
  ])
})

test('the first passed mock exam earns its badge on the finishing request only', async () => {
  const configuration = mockExamPathConfiguration(
    '60000000-0000-7000-8000-000000000011',
    constructionKind,
  )

  await createMockExamFixture(
    await resolveFixturePath(configuration),
    [{ questionCount: 2, eligibleQuestions: 2 }],
    1,
  )

  const learner = await mockExamLearner(api, configuration)
  const finished = []

  for (let attemptNumber = 1; attemptNumber <= 5; attemptNumber++) {
    const attempt = await learner.started()

    for (const question of await learner.questions(attempt)) {
      await learner.saveAnswer(attempt.id, question.position, {
        answerId: question.answers.find(option => option.text === 'A')!.id,
        expectedVersion: question.version,
      })
    }

    finished.push(
      await decode(FinishMockExamAttemptResponse)(
        await learner.request(`/attempts/${attempt.id}/finish`, 'POST'),
      ),
    )
  }

  expect(finished.map(result => result?.attempt.result?.passed)).toEqual([
    true,
    true,
    true,
    true,
    true,
  ])
  expect(finished.map(result => result?.rewards.badges.map(({ code }) => code))).toEqual([
    ['first_passed_mock_exam', 'perfect_mock_exam', 'unpaused_mock_exam_pass', 'xp_500'],
    [],
    [],
    ['xp_1000'],
    ['five_passed_mock_exams'],
  ])
  expect(await badgeCodesOf(learner.visitor)).toEqual([
    'first_passed_mock_exam',
    'five_passed_mock_exams',
    'perfect_mock_exam',
    'unpaused_mock_exam_pass',
    'xp_1000',
    'xp_500',
  ])
})
