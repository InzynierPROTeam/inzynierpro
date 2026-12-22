import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  SessionPreview,
  SessionQuestion,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { cosmeticChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Array as Arr, DateTime, Effect, Exit, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { commands, adapters, applicationServices } from '~backend/layers.js'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'
import { submitAnswer } from '~backend/modules/written-study/application/SubmitAnswerCommand.js'
import * as StudyRepositoryPostgres from '~backend/modules/written-study/infrastructure/SqlStudyRepository.js'
import { fixedWallClockLayer } from '~backend/testing/Clock.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import {
  addFixtureQuestion,
  currentReviewState,
  publishFixtureRevision,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const commandLayer = commands.pipe(Layer.provideMerge(testDatabaseLayer))

const failingReviewStateLayer = Layer.effect(
  StudyRepository,
  Effect.gen(function* () {
    const studyRepository = yield* StudyRepository

    const missingRevision = yield* Schema.decodeEffect(QuestionRevisionId)(
      SecureRandom.uuidV7Unsafe(),
    )

    return StudyRepository.of({
      ...studyRepository,
      storeReviewStates: states =>
        studyRepository.storeReviewStates(
          Arr.map(states, state => ({ ...state, substantiveRevisionId: missingRevision })),
        ),
    })
  }),
).pipe(Layer.provide(StudyRepositoryPostgres.layer))

const failingCommandLayer = applicationServices.pipe(
  Layer.provideMerge(Layer.merge(adapters, failingReviewStateLayer)),
  Layer.provideMerge(testDatabaseLayer),
)

const day1 = '2026-11-13T11:00:00.000Z'

const day1Later = '2026-11-13T19:00:00.000Z'

const day2 = '2026-11-14T11:00:00.000Z'

const learnerWithQuestion = async () => {
  const visitor = await loginForPreparation(api)
  const fixture = await createStudyFixture(studySessionSpecialization)
  const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const request = <Body>(path: string, body?: Body) =>
    learningRequest(api, visitor, `/paths/${fixture.pathId}${path}`, body)

  const startSession = async () => {
    const preview = Schema.decodeUnknownSync(SessionPreview)(
      await (await request(`/preview?documentId=${fixture.documentId}`)).json(),
    )

    return Schema.decodeUnknownSync(StudySession)(
      await (
        await request('/sessions', {
          documentId: fixture.documentId,
          questionCount: preview.settings.defaultQuestionCount,
          questionSelection: preview.questionSelection,
        })
      ).json(),
    )
  }

  const readQuestion = async (sessionId: string) =>
    Schema.decodeUnknownSync(SessionQuestion)(
      await (await request(`/sessions/${sessionId}/questions/1`)).json(),
    )

  const submitAt = (
    at: string,
    session: StudySession,
    shown: SessionQuestion,
    isCorrect: boolean,
    layer: typeof commandLayer | typeof failingCommandLayer = commandLayer,
  ) =>
    Effect.runPromiseExit(
      submitAnswer(
        visitor.userId,
        fixture.pathId,
        session.id,
        shown.position,
        shown.questionRevisionId,
        shown.answers.find(answer => answer.isCorrect === isCorrect)!.id,
      ).pipe(
        Effect.provide(Layer.merge(layer, fixedWallClockLayer(DateTime.makeUnsafe(at)))),
        Effect.scoped,
      ),
    )

  const saveNote = (text: string) =>
    visitor.jar.fetch(
      new URL(`/api/v1/study/paths/${fixture.pathId}/notes/${question.id}`, api.baseUrl),
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
      },
    )

  const answerAt = async (
    at: string,
    {
      isCorrect,
      afterExplanation = false,
      afterNote = false,
    }: { isCorrect: boolean; afterExplanation?: boolean; afterNote?: boolean },
  ) => {
    const session = await startSession()

    if (afterNote) {
      await saveNote('Memory aid.')
      await request(`/sessions/${session.id}/questions/1/assistance`, { kind: 'note' })
    }

    if (afterExplanation) {
      await request(`/sessions/${session.id}/questions/1/assistance`, { kind: 'explanation' })
    }

    const exit = await submitAt(at, session, await readQuestion(session.id), isCorrect)

    expect(Exit.isSuccess(exit)).toBe(true)
    await request(`/sessions/${session.id}/end`, {})
  }

  const state = () => currentReviewState(visitor.userId, fixture.pathId, question.id)

  return { question, request, startSession, readQuestion, submitAt, answerAt, state }
}

const minutesAfter = (at: string, minutes: number) =>
  DateTime.add(DateTime.makeUnsafe(at), { minutes })

describe('a new card', () => {
  test('an independent correct answer rates it Good', async () => {
    const learner = await learnerWithQuestion()

    expect(await learner.state()).toEqual(Option.none())

    await learner.answerAt(day1, { isCorrect: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      scheduleStatus: 'review',
      reps: 1,
      lapses: 0,
      lastReviewAt: Option.some(DateTime.makeUnsafe(day1)),
    })
  })

  test('a correct answer after the explanation rates it Again for an early independent check', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true, afterExplanation: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      scheduleStatus: 'learning',
      reps: 1,
      dueAt: minutesAfter(day1, 1),
    })
  })

  test('a correct answer after the note rates it Hard', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true, afterNote: true })

    const state = Option.getOrThrow(await learner.state())

    expect(state).toMatchObject({ scheduleStatus: 'learning', reps: 1, lapses: 0 })
    expect(DateTime.isGreaterThan(state.dueAt, minutesAfter(day1, 1))).toBe(true)
  })

  test('the explanation wins over the note', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true, afterNote: true, afterExplanation: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      scheduleStatus: 'learning',
      reps: 1,
      dueAt: minutesAfter(day1, 1),
    })
  })

  test('a wrong answer rates it Again', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: false })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      scheduleStatus: 'learning',
      reps: 1,
      dueAt: minutesAfter(day1, 1),
    })
  })
})

describe('an existing card', () => {
  test('an independent correct answer on a later day rates it Good', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    const before = Option.getOrThrow(await learner.state())
    await learner.answerAt(day2, { isCorrect: true })

    const after = Option.getOrThrow(await learner.state())

    expect(after).toMatchObject({ scheduleStatus: 'review', reps: 2, lapses: 0 })
    expect(after.stability).toBeGreaterThan(before.stability)
  })

  test('a correct answer after the note on a later day rates it Hard', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    const good = Option.getOrThrow(await learner.state())

    await learner.answerAt(day2, { isCorrect: true, afterNote: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      scheduleStatus: 'review',
      reps: 2,
      lapses: 0,
      lastReviewAt: Option.some(DateTime.makeUnsafe(day2)),
    })
    expect(Option.getOrThrow(await learner.state()).scheduledDays).toBeGreaterThanOrEqual(
      good.scheduledDays,
    )
  })

  test('a correct answer after the explanation keeps the state', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    const before = await learner.state()
    await learner.answerAt(day2, { isCorrect: true, afterExplanation: true })

    expect(await learner.state()).toEqual(before)
  })

  test('a wrong answer after the explanation rates it Again', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    await learner.answerAt(day2, { isCorrect: false, afterExplanation: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      reps: 2,
      lapses: 1,
      lastReviewAt: Option.some(DateTime.makeUnsafe(day2)),
    })
  })
})

describe('the study day', () => {
  test('a later correct answer the same day stays in history only', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    const first = await learner.state()
    await learner.answerAt(day1Later, { isCorrect: true })

    expect(await learner.state()).toEqual(first)
  })

  test('a later answer the same day does not rate even when the first one kept the state', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    const kept = await learner.state()
    await learner.answerAt(day2, { isCorrect: true, afterExplanation: true })
    await learner.answerAt('2026-11-14T19:00:00.000Z', { isCorrect: true })

    expect(await learner.state()).toEqual(kept)
  })

  test('a later wrong answer the same day still applies Again', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    await learner.answerAt(day1Later, { isCorrect: false })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      reps: 2,
      lapses: 1,
      lastReviewAt: Option.some(DateTime.makeUnsafe(day1Later)),
    })
  })

  test('a new study day starts at midnight in Warsaw, not in UTC', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt('2026-11-13T22:30:00.000Z', { isCorrect: true })
    await learner.answerAt('2026-11-13T23:30:00.000Z', { isCorrect: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({ reps: 2 })
  })

  test('answers on different UTC dates share one Warsaw study day', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt('2026-11-13T23:30:00.000Z', { isCorrect: true })
    await learner.answerAt('2026-11-14T00:30:00.000Z', { isCorrect: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({ reps: 1 })
  })
})

describe('the answer transaction', () => {
  test('retrying the same answer does not apply SRS twice', async () => {
    const learner = await learnerWithQuestion()
    const session = await learner.startSession()
    const shown = await learner.readQuestion(session.id)

    await learner.submitAt(day1, session, shown, false)
    const once = await learner.state()
    const retried = await learner.submitAt(day1, session, shown, false)

    expect(Exit.isSuccess(retried)).toBe(true)
    expect(await learner.state()).toEqual(once)
    expect(Option.getOrThrow(once)).toMatchObject({ reps: 1, lapses: 0 })
  })

  test('a failure storing the review state keeps no answer, and a retry stores both', async () => {
    const learner = await learnerWithQuestion()
    const session = await learner.startSession()
    const shown = await learner.readQuestion(session.id)

    const failed = await learner.submitAt(day1, session, shown, true, failingCommandLayer)

    expect(Exit.isFailure(failed)).toBe(true)
    expect((await learner.readQuestion(session.id)).answer).toBeNull()
    expect(await learner.state()).toEqual(Option.none())

    const retried = await learner.submitAt(day1, session, shown, true)

    expect(Exit.isSuccess(retried)).toBe(true)
    expect((await learner.readQuestion(session.id)).answer).not.toBeNull()
    expect(Option.getOrThrow(await learner.state())).toMatchObject({ reps: 1 })
  })
})

describe('revisions', () => {
  test('a cosmetic revision keeps the state', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    const before = await learner.state()
    await publishFixtureRevision(learner.question.id, cosmeticChange)

    expect(await learner.state()).toEqual(before)
  })

  test('a substantive revision resets the state to a new card', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    await publishFixtureRevision(learner.question.id)

    expect(await learner.state()).toEqual(Option.none())

    await learner.answerAt(day2, { isCorrect: true, afterExplanation: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      scheduleStatus: 'learning',
      reps: 1,
      lapses: 0,
    })
  })
  test('an answer to the replaced content keeps the reset card new', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    const session = await learner.startSession()
    const shown = await learner.readQuestion(session.id)
    await publishFixtureRevision(learner.question.id)

    expect(Exit.isSuccess(await learner.submitAt(day2, session, shown, false))).toBe(true)
    expect(await learner.state()).toEqual(Option.none())
  })

  test('an answer to the replaced content does not use up the study day of the new content', async () => {
    const learner = await learnerWithQuestion()

    await learner.answerAt(day1, { isCorrect: true })
    await publishFixtureRevision(learner.question.id)
    await learner.answerAt(day1Later, { isCorrect: true })

    expect(Option.getOrThrow(await learner.state())).toMatchObject({
      scheduleStatus: 'review',
      reps: 1,
      lastReviewAt: Option.some(DateTime.makeUnsafe(day1Later)),
    })
  })
})
