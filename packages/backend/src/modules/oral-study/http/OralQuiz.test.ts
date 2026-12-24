import {
  AnswerOralQuizCheckResponse,
  type OralQuizCheck,
  OralQuizChecksResponse,
  OralSessionQuestion,
  OralSessionQuiz,
  OralSessionQuizState,
  OralStudySession,
  SubmitOralSelfAssessmentResponse,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  firstCompletedOralQuizBadge,
  perfectOralQuizBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { DateTime, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureKnowledgeCheck,
  addFixtureOralCategory,
  addFixtureOralQuestion,
  assignFixtureOralQuestion,
  currentOralReviewState,
  oralKnowledgeCheckStatistics,
  oralSelfAssessmentStatistics,
  publishFixtureOralRevision,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  setFixtureDailyPlanTarget,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const allFormats = ['single_choice', 'true_false', 'multiple_choice'] as const

const singleChoice = [
  { text: 'Right', isCorrect: true },
  { text: 'Wrong one', isCorrect: false },
  { text: 'Wrong two', isCorrect: false },
]

const trueFalse = [
  { text: 'Prawda', isCorrect: true },
  { text: 'Fałsz', isCorrect: false },
]

const multipleChoice = [
  { text: 'Right one', isCorrect: true },
  { text: 'Right two', isCorrect: true },
  { text: 'Wrong', isCorrect: false },
  { text: 'Also wrong', isCorrect: false },
]

const learnerWithQuestions = async (questionCount: number) => {
  const visitor = await loginForPreparation(api)
  const fixture = await createStudyFixture(studySessionSpecialization)
  const categoryId = await addFixtureOralCategory()

  const questions: Array<Awaited<ReturnType<typeof addFixtureOralQuestion>>> = []

  for (let position = 1; position <= questionCount; position++) {
    questions.push(await addFixtureOralQuestion(fixture.pathId, categoryId, position))
  }

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const question = (index: number) => {
    const found = questions[index]

    if (found === undefined) {
      throw new Error(`Missing fixture question ${index}`)
    }

    return found
  }

  const base = `/paths/${fixture.pathId}/oral`

  const request = <Body>(path: string, body?: Body) =>
    learningRequest(api, visitor, `${base}${path}`, body)

  const startSession = async () =>
    Schema.decodeUnknownSync(OralStudySession)(
      await (await request('/sessions', { categoryId, questionCount })).json(),
    )

  const assessAll = async (session: OralStudySession) => {
    for (let position = 1; position <= questionCount; position++) {
      const shown = Schema.decodeUnknownSync(OralSessionQuestion)(
        await (await request(`/sessions/${session.id}/questions/${position}`)).json(),
      )

      await request(`/sessions/${session.id}/questions/${position}/self-assessment`, {
        oralRevisionId: shown.oralRevisionId,
        selfAssessment: 'easy',
      })
    }
  }

  const finishedSession = async () => {
    const session = await startSession()
    await assessAll(session)
    await request(`/sessions/${session.id}/end`, {})

    return session
  }

  const quizState = async (sessionId: string) =>
    Schema.decodeUnknownSync(OralSessionQuizState)(
      await (await request(`/sessions/${sessionId}/quiz`)).json(),
    )

  const startQuiz = (sessionId: string, formats: ReadonlyArray<string> = allFormats) =>
    request(`/sessions/${sessionId}/quiz`, { formats })

  const readChecks = async (sessionId: string, query = '') =>
    Schema.decodeUnknownSync(Schema.toCodecJson(OralQuizChecksResponse))(
      await (await request(`/sessions/${sessionId}/quiz/checks${query}`)).json(),
    )

  const readCheck = async (sessionId: string, position: number) => {
    const check = (await readChecks(sessionId)).data.find(
      candidate => candidate.position === position,
    )

    if (check === undefined) {
      throw new Error(`Missing quiz check ${position}`)
    }

    return check
  }

  const answer = (sessionId: string, position: number, optionIds: ReadonlyArray<string>) =>
    request(`/sessions/${sessionId}/quiz/checks/${position}/answer`, { optionIds })

  const answered = async (response: Response) =>
    Schema.decodeUnknownSync(AnswerOralQuizCheckResponse)(await response.json())

  return {
    visitor,
    fixture,
    categoryId,
    questions,
    question,
    request,
    startSession,
    assessAll,
    finishedSession,
    quizState,
    startQuiz,
    readCheck,
    answer,
    answered,
    readChecks,
  }
}

const optionIdsByText = (check: OralQuizCheck, texts: ReadonlyArray<string>) =>
  check.options.filter(option => texts.includes(option.text)).map(option => option.id)

describe('quiz offer', () => {
  test('is offered only after the session ends and only for compatible checks', async () => {
    const learner = await learnerWithQuestions(2)
    const replaced = learner.question(0)
    const kept = learner.question(1)

    await addFixtureKnowledgeCheck(replaced.id, replaced.revisionId, 'single_choice', singleChoice)
    await publishFixtureOralRevision(replaced.id)
    await addFixtureKnowledgeCheck(kept.id, kept.revisionId, 'true_false', trueFalse)
    await addFixtureKnowledgeCheck(
      kept.id,
      kept.revisionId,
      'multiple_choice',
      multipleChoice,
      false,
    )

    const session = await learner.startSession()

    expect(await learner.quizState(session.id)).toEqual({ quiz: null, availableFormats: [] })
    expect((await learner.startQuiz(session.id)).status).toBe(409)

    await learner.assessAll(session)
    await learner.request(`/sessions/${session.id}/end`, {})

    expect(await learner.quizState(session.id)).toEqual({
      quiz: null,
      availableFormats: ['true_false'],
    })
    expect((await learner.startQuiz(session.id, ['single_choice'])).status).toBe(409)
  })

  test('stops offering a new quiz for an answer that now needs re-approval', async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)
    await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', trueFalse)
    const session = await learner.finishedSession()

    expect(await learner.quizState(session.id)).toMatchObject({ availableFormats: ['true_false'] })

    await publishFixtureOralRevision(question.id)

    expect(await learner.quizState(session.id)).toEqual({ quiz: null, availableFormats: [] })
    expect((await learner.startQuiz(session.id)).status).toBe(409)
  })

  test('keeps a cosmetic oral revision compatible with its checks', async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)

    await addFixtureKnowledgeCheck(question.id, question.revisionId, 'single_choice', singleChoice)
    await publishFixtureOralRevision(question.id, 'cosmetic')

    const session = await learner.finishedSession()

    expect(await learner.quizState(session.id)).toMatchObject({
      availableFormats: ['single_choice'],
    })
  })

  test('is not offered for another learner’s session', async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)
    await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', trueFalse)
    const session = await learner.finishedSession()
    const stranger = await loginForPreparation(api)

    await learningRequest(
      api,
      stranger,
      '/onboarding',
      Schema.encodeSync(CompleteOnboardingPayload)(learner.fixture.config),
    )

    const path = `/paths/${learner.fixture.pathId}/oral/sessions/${session.id}/quiz`

    expect(await (await learningRequest(api, stranger, path)).json()).toBeNull()
    expect((await learningRequest(api, stranger, path, { formats: allFormats })).status).toBe(404)
  })
})

describe('quiz badges', () => {
  test.each([
    ['every check of a full quiz is answered correctly', 'Right', true],
    ['one check of a full quiz is answered wrongly', 'Wrong one', false],
  ] as const)('grants the perfect quiz badge only when %s', async (_, lastAnswer, isPerfect) => {
    const learner = await learnerWithQuestions(5)

    for (const question of learner.questions) {
      await addFixtureKnowledgeCheck(
        question.id,
        question.revisionId,
        'single_choice',
        singleChoice,
      )
    }

    const session = await learner.finishedSession()
    expect((await learner.startQuiz(session.id)).status).toBe(200)
    const badges: Array<string> = []

    for (let position = 1; position <= 5; position++) {
      const check = await learner.readCheck(session.id, position)
      const selected = optionIdsByText(check, [position === 5 ? lastAnswer : 'Right'])
      const answered = await learner.answered(await learner.answer(session.id, position, selected))

      badges.push(...answered.rewards.badges.map(badge => badge.code))
    }

    expect(badges).toContain(firstCompletedOralQuizBadge)
    expect(badges.includes(perfectOralQuizBadge)).toBe(isPerfect)
  })
})

describe('quiz start', () => {
  test('draws up to five checks over different session questions and keeps one quiz per session', async () => {
    const learner = await learnerWithQuestions(6)

    for (const question of learner.questions) {
      await addFixtureKnowledgeCheck(
        question.id,
        question.revisionId,
        'single_choice',
        singleChoice,
      )
      await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', trueFalse)
    }

    const session = await learner.finishedSession()
    const response = await learner.startQuiz(session.id)
    expect(response.status).toBe(200)
    const quiz = Schema.decodeUnknownSync(OralSessionQuiz)(await response.json())

    expect(quiz).toMatchObject({
      sessionId: session.id,
      checkCount: 5,
      answeredCount: 0,
      isCompleted: false,
    })

    const checks = await learner.readChecks(session.id)
    expect(checks.data).toHaveLength(5)
    expect(checks.data.every(check => check.result === null)).toBe(true)

    const again = Schema.decodeUnknownSync(OralSessionQuiz)(
      await (await learner.startQuiz(session.id)).json(),
    )

    expect(again).toEqual(quiz)
    expect(await learner.quizState(session.id)).toEqual({ quiz, availableFormats: [] })
  })

  test('covers each session question once before repeating one', async () => {
    const learner = await learnerWithQuestions(3)
    const checkQuestion = new Map<string, OralQuestionId>()

    for (const question of learner.questions) {
      for (const format of ['single_choice', 'multiple_choice'] as const) {
        const check = await addFixtureKnowledgeCheck(
          question.id,
          question.revisionId,
          format,
          format === 'single_choice' ? singleChoice : multipleChoice,
        )

        for (const option of check.options) {
          checkQuestion.set(option.id, question.id)
        }
      }
    }

    const session = await learner.finishedSession()

    await learner.startQuiz(session.id)
    const { data: checks } = await learner.readChecks(session.id)

    const covered = checks.map(check =>
      check.options.map(option => checkQuestion.get(option.id)).at(0),
    )

    expect(covered).toHaveLength(5)
    expect(new Set(covered.slice(0, 3))).toEqual(new Set(learner.questions.map(q => q.id)))
  })

  test('stores the option order of each check', async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)
    await addFixtureKnowledgeCheck(
      question.id,
      question.revisionId,
      'multiple_choice',
      multipleChoice,
    )
    const session = await learner.finishedSession()
    await learner.startQuiz(session.id)

    const first = await learner.readCheck(session.id, 1)

    expect(first.options.map(option => option.text).toSorted()).toEqual(
      multipleChoice.map(option => option.text).toSorted(),
    )
    expect(await learner.readCheck(session.id, 1)).toEqual(first)
  })
})

describe('quiz answers', () => {
  test('returns the knowledge-check revision with feedback for a checked quiz question', async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)

    const revision = await addFixtureKnowledgeCheck(
      question.id,
      question.revisionId,
      'true_false',
      trueFalse,
    )

    const session = await learner.finishedSession()
    await learner.startQuiz(session.id)

    const check = await learner.readCheck(session.id, 1)
    expect(check.result).toBeNull()

    const response = await learner.answer(session.id, 1, optionIdsByText(check, ['Prawda']))
    expect(response.status).toBe(200)
    expect((await learner.answered(response)).check.result).toMatchObject({
      knowledgeCheckRevisionId: revision.revisionId,
    })
    expect((await learner.readCheck(session.id, 1)).result).toMatchObject({
      knowledgeCheckRevisionId: revision.revisionId,
    })
  })

  const learnerWithMultipleChoiceQuiz = async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)
    await addFixtureKnowledgeCheck(
      question.id,
      question.revisionId,
      'multiple_choice',
      multipleChoice,
    )
    const session = await learner.finishedSession()
    await learner.startQuiz(session.id)

    return { ...learner, question, session, check: await learner.readCheck(session.id, 1) }
  }

  test('scores multiple choice binary and shows missed and wrong options with the explanation', async () => {
    const { session, check, answer } = await learnerWithMultipleChoiceQuiz()
    const selected = optionIdsByText(check, ['Right one', 'Wrong'])

    const response = await answer(session.id, 1, selected)
    expect(response.status).toBe(200)

    const { check: answered, quiz } = Schema.decodeUnknownSync(AnswerOralQuizCheckResponse)(
      await response.json(),
    )

    expect(answered.result).toMatchObject({
      isCorrect: false,
      explanation: { content: expect.any(Object) },
    })
    expect(answered.result?.correctOptionIds.toSorted()).toEqual(
      optionIdsByText(check, ['Right one', 'Right two']).toSorted(),
    )
    expect(answered.result?.selectedOptionIds.toSorted()).toEqual(selected.toSorted())
    expect(quiz).toMatchObject({ answeredCount: 1, isCompleted: true })
    expect(quiz).not.toHaveProperty('score')
  })

  test('accepts the complete set of correct options as correct', async () => {
    const learner = await learnerWithMultipleChoiceQuiz()

    const { check } = await learner.answered(
      await learner.answer(
        learner.session.id,
        1,
        optionIdsByText(learner.check, ['Right one', 'Right two']),
      ),
    )

    expect(check.result?.isCorrect).toBe(true)
  })

  test('keeps answers final while retries are safe', async () => {
    const { session, check, answer, answered, readCheck } = await learnerWithMultipleChoiceQuiz()
    const selected = optionIdsByText(check, ['Right two'])

    const first = await answered(await answer(session.id, 1, selected))
    const retry = await answer(session.id, 1, selected)
    expect(retry.status).toBe(200)
    expect(await answered(retry)).toEqual({
      ...first,
      awardedXp: 0,
      rewards: { badges: [], roundReward: null },
    })

    expect((await answer(session.id, 1, optionIdsByText(check, ['Right one']))).status).toBe(409)
    expect((await readCheck(session.id, 1)).result?.selectedOptionIds).toEqual(selected)
  })

  test('rejects selections that do not fit the check', async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)
    await addFixtureKnowledgeCheck(question.id, question.revisionId, 'single_choice', singleChoice)
    const session = await learner.finishedSession()
    await learner.startQuiz(session.id)
    const check = await learner.readCheck(session.id, 1)

    expect((await learner.answer(session.id, 1, [])).status).toBe(422)
    expect((await learner.answer(session.id, 1, [SecureRandom.uuidV7Unsafe()])).status).toBe(422)
    expect(
      (
        await learner.answer(
          session.id,
          1,
          check.options.slice(0, 2).map(option => option.id),
        )
      ).status,
    ).toBe(422)
    expect(
      (
        await learner.answer(
          session.id,
          2,
          check.options.slice(0, 1).map(option => option.id),
        )
      ).status,
    ).toBe(404)
  })

  test('lets the learner skip a check and completes without a score once every check is answered', async () => {
    const learner = await learnerWithQuestions(2)

    for (const question of learner.questions) {
      await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', trueFalse)
    }

    const session = await learner.finishedSession()
    await learner.startQuiz(session.id)

    const second = await learner.readCheck(session.id, 2)
    await learner.answer(session.id, 2, optionIdsByText(second, ['Fałsz']))

    const skipped = await learner.quizState(session.id)
    expect(skipped.quiz).toMatchObject({ answeredCount: 1, isCompleted: false })
    expect(
      (await learner.readChecks(session.id)).data.map(check => check.result?.isCorrect ?? null),
    ).toEqual([null, false])

    const first = await learner.readCheck(session.id, 1)
    await learner.answer(session.id, 1, optionIdsByText(first, ['Prawda']))

    const { quiz } = await learner.quizState(session.id)

    expect(quiz).toMatchObject({ answeredCount: 2, isCompleted: true })
    expect(
      (await learner.readChecks(session.id)).data.map(check => check.result?.isCorrect),
    ).toEqual([true, false])
  })

  test('pages through the checks in their quiz order', async () => {
    const learner = await learnerWithQuestions(3)

    for (const question of learner.questions) {
      await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', trueFalse)
    }

    const session = await learner.finishedSession()
    await learner.startQuiz(session.id)

    const first = await learner.readChecks(session.id, '?limit=2')
    expect(first.data.map(check => check.position)).toEqual([1, 2])
    expect(first.meta).toMatchObject({ hasMore: true, nextCursor: expect.any(String) })

    const second = await learner.readChecks(
      session.id,
      `?limit=2&cursor=${first.meta.nextCursor ?? ''}`,
    )

    expect(second.data.map(check => check.position)).toEqual([3])
    expect(second.meta.hasMore).toBe(false)
    expect((await learner.request(`/sessions/${session.id}/quiz/checks?cursor=nope`)).status).toBe(
      400,
    )
  })

  test('refuses to resume with an unsupported format and keeps the fixed set', async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)
    await addFixtureKnowledgeCheck(
      question.id,
      question.revisionId,
      'multiple_choice',
      multipleChoice,
    )
    const session = await learner.finishedSession()

    const quiz = await (await learner.startQuiz(session.id)).json()
    const resumed = await learner.startQuiz(session.id, ['single_choice', 'true_false'])

    expect(resumed.status).toBe(422)
    expect(await resumed.json()).toMatchObject({ type: 'oral_quiz_format_unsupported' })
    expect((await learner.quizState(session.id)).quiz).toEqual(quiz)
  })
})

describe('quiz evidence', () => {
  const learnerWithTrueFalseQuiz = async () => {
    const learner = await learnerWithQuestions(1)
    const question = learner.question(0)
    await addFixtureKnowledgeCheck(question.id, question.revisionId, 'true_false', trueFalse)
    const session = await learner.finishedSession()
    await learner.startQuiz(session.id)

    const state = () =>
      currentOralReviewState(learner.visitor.userId, learner.fixture.pathId, question.id)

    return { ...learner, session, state, check: await learner.readCheck(session.id, 1) }
  }

  test('a wrong answer applies Again to the linked oral question without changing the self-assessment', async () => {
    const learner = await learnerWithTrueFalseQuiz()
    const before = Option.getOrThrow(await learner.state())

    await learner.answer(learner.session.id, 1, optionIdsByText(learner.check, ['Fałsz']))

    const after = Option.getOrThrow(await learner.state())
    expect(after.reps).toBe(before.reps + 1)
    expect(after.lapses).toBe(before.lapses + 1)
    expect(after.dueAt.epochMilliseconds).toBeLessThan(before.dueAt.epochMilliseconds)

    const shown = Schema.decodeUnknownSync(OralSessionQuestion)(
      await (await learner.request(`/sessions/${learner.session.id}/questions/1`)).json(),
    )

    expect(shown.selfAssessment?.value).toBe('easy')
  })

  test('a correct answer leaves the oral review state unchanged', async () => {
    const learner = await learnerWithTrueFalseQuiz()
    const before = await learner.state()

    await learner.answer(learner.session.id, 1, optionIdsByText(learner.check, ['Prawda']))

    expect(await learner.state()).toEqual(before)
  })
})

test('oral self-assessments earn XP once per question each day', async () => {
  const learner = await learnerWithQuestions(1)
  await setFixtureDailyPlanTarget(api, learner.visitor, learner.fixture.pathId, 1, 'oral')

  const total = async () =>
    (await learner.visitor.jar.fetch(new URL('/api/v1/learning-xp', api.baseUrl))).json()

  await learner.finishedSession()
  expect(await total()).toEqual({
    total: 52,
    badges: [
      { code: 'first_daily_plan', earnedAt: expect.any(String) },
      { code: 'first_oral_session', earnedAt: expect.any(String) },
    ],
  })
  await learner.finishedSession()
  expect(await total()).toMatchObject({ total: 52 })
  const tomorrow = await startTestApi({ now: DateTime.makeUnsafe('2026-11-13T23:00:00Z') })

  try {
    const request = <Body>(path: string, body?: Body) =>
      learningRequest(
        tomorrow,
        learner.visitor,
        `/paths/${learner.fixture.pathId}/oral${path}`,
        body,
      )

    const session = Schema.decodeUnknownSync(OralStudySession)(
      await (
        await request('/sessions', {
          categoryId: learner.categoryId,
          questionCount: 1,
        })
      ).json(),
    )

    const assessed = await request(`/sessions/${session.id}/questions/1/self-assessment`, {
      oralRevisionId: learner.question(0).revisionId,
      selfAssessment: 'hard',
    })

    expect(assessed.status).toBe(200)
    expect(await assessed.json()).toMatchObject({ awardedXp: 2 })
    expect(await total()).toMatchObject({ total: 54 })
  } finally {
    await tomorrow.close()
  }
})

test('quiz checks earn one XP plus a correct bonus once in each quiz', async () => {
  const learner = await learnerWithQuestions(1)
  await setFixtureDailyPlanTarget(api, learner.visitor, learner.fixture.pathId, 1, 'oral')
  const question = learner.question(0)
  await addFixtureKnowledgeCheck(question.id, question.revisionId, 'single_choice', singleChoice)

  const total = async () =>
    (await learner.visitor.jar.fetch(new URL('/api/v1/learning-xp', api.baseUrl))).json()

  for (const [correct, quizXp, totalXp] of [
    [false, 1, 78],
    [true, 2, 80],
  ] as const) {
    const session = await learner.finishedSession()
    expect((await learner.startQuiz(session.id)).status).toBe(200)
    const check = await learner.readCheck(session.id, 1)
    const selected = optionIdsByText(check, [correct ? 'Right' : 'Wrong one'])
    const response = await learner.answer(session.id, 1, selected)
    expect(response.status).toBe(200)
    const answered = await learner.answered(response)
    expect(answered).toMatchObject({
      awardedXp: quizXp,
      quiz: { earnedXp: quizXp, isCompleted: true },
    })
    expect(await total()).toMatchObject({ total: totalXp })
    expect(await learner.answered(await learner.answer(session.id, 1, selected))).toEqual({
      ...answered,
      awardedXp: 0,
      rewards: { badges: [], roundReward: null },
    })
    expect(await total()).toMatchObject({ total: totalXp })
    expect(await learner.quizState(session.id)).toMatchObject({ quiz: { earnedXp: quizXp } })
  }

  const streak = await learner.visitor.jar.fetch(new URL('/api/v1/streak', api.baseUrl))

  expect(await streak.json()).toMatchObject({ todayAnswerCount: 4 })
})

test('a quiz keeps the XP of each of its checks', async () => {
  const learner = await learnerWithQuestions(2)

  for (const index of [0, 1]) {
    const question = learner.question(index)

    await addFixtureKnowledgeCheck(question.id, question.revisionId, 'single_choice', singleChoice)
  }

  const session = await learner.finishedSession()
  expect((await learner.startQuiz(session.id)).status).toBe(200)

  for (const [position, text] of [
    [1, 'Right'],
    [2, 'Wrong one'],
  ] as const) {
    const check = await learner.readCheck(session.id, position)

    await learner.answer(session.id, position, optionIdsByText(check, [text]))
  }

  expect(await learner.quizState(session.id)).toMatchObject({ quiz: { earnedXp: 3 } })
})

test('concurrent oral answers on different paths share the question daily limit', async () => {
  const learner = await learnerWithQuestions(1)
  const other = await createStudyFixture('60000000-0000-7000-8000-000000000006')
  await assignFixtureOralQuestion(other.pathId, learner.question(0))
  await learningRequest(
    api,
    learner.visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(other.config),
  )
  await setFixtureDailyPlanTarget(api, learner.visitor, learner.fixture.pathId, 1, 'oral')
  await setFixtureDailyPlanTarget(api, learner.visitor, other.pathId, 1, 'oral')
  const first = await learner.startSession()

  const second = Schema.decodeUnknownSync(OralStudySession)(
    await (
      await learningRequest(api, learner.visitor, `/paths/${other.pathId}/oral/sessions`, {
        categoryId: learner.categoryId,
        questionCount: 1,
      })
    ).json(),
  )

  const submit = async (pathId: string, sessionId: string) => {
    const response = await learningRequest(
      api,
      learner.visitor,
      `/paths/${pathId}/oral/sessions/${sessionId}/questions/1/self-assessment`,
      {
        oralRevisionId: learner.question(0).revisionId,
        selfAssessment: 'easy',
      },
    )

    expect(response.status).toBe(200)

    return Schema.decodeUnknownSync(SubmitOralSelfAssessmentResponse)(await response.json())
  }

  const results = await Promise.all([
    submit(learner.fixture.pathId, first.id),
    submit(other.pathId, second.id),
  ])

  expect(results.map(result => result.awardedXp).sort((left, right) => left - right)).toEqual([
    0, 2,
  ])
  expect(
    await (await learner.visitor.jar.fetch(new URL('/api/v1/learning-xp', api.baseUrl))).json(),
  ).toEqual({ total: 27, badges: [{ code: 'first_daily_plan', earnedAt: expect.any(String) }] })
})

test('self-assessments and quiz checks update anonymous statistics once per answer', async () => {
  const learner = await learnerWithQuestions(1)
  const question = learner.question(0)

  const check = await addFixtureKnowledgeCheck(
    question.id,
    question.revisionId,
    'true_false',
    trueFalse,
  )

  const studyDay = studyDayOf(catalogueTestTime).start

  const session = await learner.finishedSession()
  await learner.startQuiz(session.id)
  const wrong = optionIdsByText(await learner.readCheck(session.id, 1), ['Fałsz'])

  expect((await learner.answer(session.id, 1, wrong)).status).toBe(200)
  expect((await learner.answer(session.id, 1, wrong)).status).toBe(200)

  expect(await oralSelfAssessmentStatistics(question.revisionId)).toEqual([
    { studyDay, selfAssessment: 'easy', assessmentCount: 1 },
  ])
  expect(await oralKnowledgeCheckStatistics(check.revisionId)).toEqual([
    { studyDay, answerCount: 1, correctCount: 0 },
  ])
})
