import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

export const minutesIn = (minutes: number) => DateTime.add(catalogueTestTime, { minutes })

export const isoMinutesIn = (minutes: number) => DateTime.formatIso(minutesIn(minutes))

export const atMinute = (minutes: number) =>
  BusinessClock.use(businessClock => businessClock.set(minutesIn(minutes)))

export const onboardedLearner = Effect.fnUntraced(function* (
  configuration: typeof examConfiguration = examConfiguration,
) {
  const learner = yield* signedInVisitor

  yield* learner.client.Preparation.CompleteOnboarding({ payload: configuration })

  return learner
})

type Learner = Effect.Success<ReturnType<typeof onboardedLearner>>

export type Client = Learner['client']

export const onPath = (learner: Learner, pathId: QualificationPathId) => {
  const mockExams = learner.client.MockExams
  const path = { qualificationPathId: pathId }
  const attempt = (attemptId: MockExamAttemptId) => ({ params: { ...path, attemptId } })

  const questionAt = (attemptId: MockExamAttemptId, position: number) => ({
    params: { ...path, attemptId, position: AttemptQuestionPosition.make(position) },
  })

  const question = (attemptId: MockExamAttemptId, position: number) =>
    mockExams.GetAttemptQuestion(questionAt(attemptId, position))

  return {
    ...learner,
    pathId,
    preview: () => mockExams.GetMockExamPreview({ params: path }),
    start: () => mockExams.StartMockExamAttempt({ params: path }),
    retry: (attemptId: MockExamAttemptId) => mockExams.RetryMockExamAttempt(attempt(attemptId)),
    latest: () => mockExams.GetLatestMockExamAttempt({ params: path }),
    read: (attemptId: MockExamAttemptId) => mockExams.GetMockExamAttempt(attempt(attemptId)),
    pause: (attemptId: MockExamAttemptId) => mockExams.PauseMockExamAttempt(attempt(attemptId)),
    resume: (attemptId: MockExamAttemptId) => mockExams.ResumeMockExamAttempt(attempt(attemptId)),
    finish: (attemptId: MockExamAttemptId) => mockExams.FinishMockExamAttempt(attempt(attemptId)),
    abandon: (attemptId: MockExamAttemptId) => mockExams.AbandonMockExamAttempt(attempt(attemptId)),
    review: (
      attemptId: MockExamAttemptId,
      query: Parameters<typeof mockExams.GetAttemptReview>[0]['query'] = {},
    ) => mockExams.GetAttemptReview({ ...attempt(attemptId), query }),
    history: (query: Parameters<typeof mockExams.GetMockExamHistory>[0]['query'] = {}) =>
      mockExams.GetMockExamHistory({ params: path, query }),
    question,
    questions: (attemptId: MockExamAttemptId, count: number) =>
      Effect.forEach(
        Array.from({ length: count }, (_, index) => index + 1),
        position => question(attemptId, position).pipe(Effect.map(found => found!)),
      ),
    save: (
      attemptId: MockExamAttemptId,
      position: number,
      payload: Parameters<typeof mockExams.SaveAttemptAnswer>[0]['payload'],
    ) => mockExams.SaveAttemptAnswer({ ...questionAt(attemptId, position), payload }),
    flag: (attemptId: MockExamAttemptId, position: number, isFlagged: boolean) =>
      mockExams.FlagAttemptQuestion({
        ...questionAt(attemptId, position),
        payload: { isFlagged },
      }),
    answer: Effect.fnUntraced(function* (
      attemptId: MockExamAttemptId,
      position: number,
      text: 'A' | 'B',
    ) {
      const current = (yield* question(attemptId, position))!

      return yield* mockExams.SaveAttemptAnswer({
        ...questionAt(attemptId, position),
        payload: {
          answerId: current.answers.find(answer => answer.text === text)!.id,
          expectedVersion: current.version,
        },
      })
    }),
  }
}
