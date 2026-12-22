import type { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type {
  ExamFeedbackAnswers,
  SaveExamFeedbackPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import {
  ExamFeedback,
  SavedExamFeedback,
  PathExamFeedbackResponse,
} from '@inzpro/api-contracts/modules/submissions/responses'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { DateTime, Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  learningRequest,
  loginForPreparation,
  technicalConfiguration,
  technicalPathA,
} from '~backend/testing/legacy/Preparation.js'
import { createExamFeedbackSessionFixture } from '~backend/testing/legacy/SubmissionsFixtures.js'

let api: TestApi
let dayBeforeWrittenExam: TestApi
let dayAfterApproximateOralExam: TestApi
let monthsLater: TestApi

beforeAll(async () => {
  ;[api, dayBeforeWrittenExam, dayAfterApproximateOralExam, monthsLater] = await Promise.all([
    startTestApi(),
    startTestApi({ now: DateTime.makeUnsafe('2026-11-05T22:59:00.000Z') }),
    startTestApi({ now: DateTime.makeUnsafe('2026-11-28T12:00:00.000Z') }),
    startTestApi({ now: DateTime.makeUnsafe('2027-03-01T12:00:00.000Z') }),
  ])
})

afterAll(() =>
  Promise.all(
    [api, dayBeforeWrittenExam, dayAfterApproximateOralExam, monthsLater].map(started =>
      started.close(),
    ),
  ),
)

const writtenExamDay = '2026-11-06T07:00:00.000Z'

const approximateOralExamDay = '2026-11-26T23:00:00.000Z'

const decodePathFeedback = Schema.decodeUnknownSync(Schema.toCodecJson(PathExamFeedbackResponse))
const decodeFeedback = Schema.decodeUnknownSync(Schema.toCodecJson(ExamFeedback))

const unanswered: typeof ExamFeedbackAnswers.Encoded = {
  declaredResult: null,
  difficulty: null,
  usefulness: null,
  npsScore: null,
  opinion: null,
  opinionQuoteConsent: false,
  suggestions: null,
}

const learnerAfterExam = async (
  overrides: Partial<typeof CompleteOnboardingPayload.Encoded> = {},
) => {
  const examSessionId = await createExamFeedbackSessionFixture({
    writtenAt: writtenExamDay,
    oralPlanningAt: approximateOralExamDay,
    selectionClosesAt: '2026-12-31T00:00:00.000Z',
  })

  const learner = await loginForPreparation(api)

  const onboarding = await learningRequest(dayBeforeWrittenExam, learner, '/onboarding', {
    ...technicalConfiguration,
    examSessionId,
    ...overrides,
  })

  expect(onboarding.status, await onboarding.clone().text()).toBe(200)

  return { learner, examSessionId }
}

const feedbackUrl = (on: TestApi, path: string) =>
  new URL(`/api/v1/submissions/paths/${technicalPathA}/exam-feedback${path}`, on.baseUrl)

const feedbackParts = async (visitor: TestVisitor, on = api) => {
  const response = await visitor.jar.fetch(feedbackUrl(on, ''))
  expect(response.status, await response.clone().text()).toBe(200)

  return decodePathFeedback(await response.json()).parts
}

const afterExamFlags = async (visitor: TestVisitor, on = api) =>
  Object.fromEntries(
    (await feedbackParts(visitor, on)).map(part => [part.examPart, part.isAfterExam]),
  )

const put = <Body>(visitor: TestVisitor, path: string, body: Body, on = api) =>
  visitor.jar.fetch(feedbackUrl(on, path), {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const save = (
  visitor: TestVisitor,
  part: ExamPart,
  body: typeof SaveExamFeedbackPayload.Encoded,
  on = api,
) => put(visitor, `/${part}`, body, on)

const saved = async (
  visitor: TestVisitor,
  part: ExamPart,
  body: typeof SaveExamFeedbackPayload.Encoded,
  on = api,
) => {
  const response = await save(visitor, part, body, on)
  expect(response.status, await response.clone().text()).toBe(200)

  return decodeFeedback(await response.json())
}

const dismiss = (visitor: TestVisitor, part: ExamPart, examSessionId: string) =>
  put(visitor, `/${part}/dismissal`, { examSessionId })

describe('post-exam feedback on a path', () => {
  test('each part counts as after the exam from its exam day, with no end', async () => {
    const { learner, examSessionId } = await learnerAfterExam()

    expect(await afterExamFlags(learner, dayBeforeWrittenExam)).toEqual({
      written: false,
      oral: false,
    })
    expect(await feedbackParts(learner)).toEqual([
      {
        examPart: 'written',
        examSession: { id: examSessionId, name: 'Test-only feedback session' },
        isAfterExam: true,
        isDismissed: false,
        isCompleted: false,
        nextStep: 'result',
        answers: unanswered,
      },
      {
        examPart: 'oral',
        examSession: { id: examSessionId, name: 'Test-only feedback session' },
        isAfterExam: false,
        isDismissed: false,
        isCompleted: false,
        nextStep: 'result',
        answers: unanswered,
      },
    ])
    expect(await afterExamFlags(learner, dayAfterApproximateOralExam)).toEqual({
      written: true,
      oral: true,
    })
    expect(await afterExamFlags(learner, monthsLater)).toEqual({ written: true, oral: true })
  })

  test('the oral part counts from the personal oral date before the approximate oral date', async () => {
    const { learner } = await learnerAfterExam({ oralExamDate: '2026-11-09T23:00:00.000Z' })

    expect(await afterExamFlags(learner)).toEqual({ written: true, oral: true })
  })

  test('only the parts in the exam access scope are listed', async () => {
    const { learner } = await learnerAfterExam({ accessScope: 'oral' })

    expect((await feedbackParts(learner)).map(part => part.examPart)).toEqual(['oral'])
  })

  test('dismissing marks only that part and keeps its answers editable', async () => {
    const { learner, examSessionId } = await learnerAfterExam()
    const answers = { ...unanswered, npsScore: 7 }

    await saved(learner, 'written', { examSessionId, step: 'nps', answers })

    const response = await dismiss(learner, 'written', examSessionId)
    expect(response.status).toBe(200)
    expect(decodeFeedback(await response.json())).toMatchObject({ isDismissed: true, answers })

    expect(
      (await feedbackParts(learner)).map(({ examPart, isDismissed }) => ({
        examPart,
        isDismissed,
      })),
    ).toEqual([
      { examPart: 'written', isDismissed: true },
      { examPart: 'oral', isDismissed: false },
    ])

    const updated = { ...answers, declaredResult: 'passed' } as const

    expect(
      await saved(learner, 'written', {
        examSessionId,
        step: 'result',
        answers: updated,
      }),
    ).toMatchObject({
      isDismissed: true,
      answers: updated,
    })
  })
})

describe('saving post-exam feedback', () => {
  test('partial answers persist, the record is completed later and the result updated', async () => {
    const { learner, examSessionId } = await learnerAfterExam()

    const partial = { ...unanswered, declaredResult: 'pending', difficulty: 4 } as const

    expect(
      await saved(learner, 'written', { examSessionId, step: 'difficulty', answers: partial }),
    ).toMatchObject({
      examPart: 'written',
      answers: partial,
    })
    expect((await feedbackParts(learner))[0]?.answers).toEqual(partial)

    const completed = {
      declaredResult: 'pending',
      difficulty: 4,
      usefulness: 5,
      npsScore: 9,
      opinion: 'Pytania z bazy bardzo pomogły.',
      opinionQuoteConsent: true,
      suggestions: 'Więcej pytań z warunków technicznych.',
    } as const

    await saved(learner, 'written', { examSessionId, step: 'opinion', answers: completed })

    const updated = { ...completed, declaredResult: 'passed' } as const

    await saved(
      learner,
      'written',
      { examSessionId, step: 'result', answers: updated },
      monthsLater,
    )

    expect((await feedbackParts(learner))[0]?.answers).toEqual(updated)
  })

  test('the last step grants each after-exam feedback badge once', async () => {
    const { learner, examSessionId } = await learnerAfterExam()
    const decodeSaved = Schema.decodeUnknownSync(Schema.toCodecJson(SavedExamFeedback))

    for (const examPart of ['written', 'oral'] as const) {
      const payload = { examSessionId, step: 'opinion', answers: unanswered } as const
      const first = await save(learner, examPart, payload, monthsLater)
      expect(decodeSaved(await first.json()).rewards.badges).toEqual([
        { code: examPart === 'written' ? 'written_exam_feedback' : 'oral_exam_feedback', xp: 50 },
      ])
      const repeated = await save(learner, examPart, payload, monthsLater)
      expect(decodeSaved(await repeated.json()).rewards.badges).toEqual([])
    }
  })

  test('each confirmed step moves the survey on and the last one starts it over', async () => {
    const { learner, examSessionId } = await learnerAfterExam()

    const progress = async (step: typeof SaveExamFeedbackPayload.Encoded.step) => {
      const { nextStep, isCompleted } = await saved(learner, 'oral', {
        examSessionId,
        step,
        answers: unanswered,
      })

      return { nextStep, isCompleted }
    }

    expect(await progress('result')).toEqual({ nextStep: 'difficulty', isCompleted: false })
    expect(await progress('difficulty')).toEqual({ nextStep: 'usefulness', isCompleted: false })
    expect((await feedbackParts(learner))[1]).toMatchObject({ nextStep: 'usefulness' })
    expect(await progress('opinion')).toEqual({ nextStep: 'result', isCompleted: true })
    expect(await progress('result')).toEqual({ nextStep: 'difficulty', isCompleted: true })
  })

  test('feedback can be saved at any time, even before the exam', async () => {
    const { learner, examSessionId } = await learnerAfterExam()
    const answers = { ...unanswered, usefulness: 3 }

    expect(
      (
        await save(
          learner,
          'oral',
          { examSessionId, step: 'usefulness', answers },
          dayBeforeWrittenExam,
        )
      ).status,
    ).toBe(200)
    expect((await feedbackParts(learner))[1]?.answers).toEqual(answers)
  })

  test('feedback for a session other than the current goal is refused', async () => {
    const { learner } = await learnerAfterExam()

    const otherSession = await save(learner, 'written', {
      examSessionId: technicalConfiguration.examSessionId,
      step: 'result',
      answers: unanswered,
    })

    expect(otherSession.status).toBe(409)
    expect(await otherSession.json()).toMatchObject({ type: 'exam_feedback_session_not_current' })
    expect((await dismiss(learner, 'oral', technicalConfiguration.examSessionId)).status).toBe(409)
  })

  test('a part outside the exam access scope is refused', async () => {
    const { learner, examSessionId } = await learnerAfterExam({ accessScope: 'written' })

    expect((await dismiss(learner, 'oral', examSessionId)).status).toBe(403)
  })

  test('one record per assignment, session and part', async () => {
    const { learner, examSessionId } = await learnerAfterExam()

    await saved(learner, 'written', {
      examSessionId,
      step: 'difficulty',
      answers: { ...unanswered, difficulty: 2 },
    })
    await saved(learner, 'written', {
      examSessionId,
      step: 'difficulty',
      answers: { ...unanswered, difficulty: 3 },
    })

    const parts = await feedbackParts(learner)

    expect(parts.filter(part => part.examPart === 'written')).toHaveLength(1)
    expect(parts[0]?.answers.difficulty).toBe(3)
  })

  test('answers outside their scales are rejected', async () => {
    const { learner, examSessionId } = await learnerAfterExam()

    const response = await put(learner, '/written', {
      examSessionId,
      step: 'nps',
      answers: { ...unanswered, npsScore: 11 },
    })

    expect(response.status).toBe(400)
  })
})
