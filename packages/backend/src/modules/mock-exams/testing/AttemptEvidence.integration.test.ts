import { expect } from '@effect/vitest'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { DateTime, Effect, Option } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import {
  examConfiguration,
  examRuntime,
  publishExam,
  withdrawExamQuestion,
  xpTotalsOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { questionStatisticsOf, reviewCardOf } from '~backend/testing/WrittenStudyStatements.js'

import * as FinishAttemptAtDeadlineCommand from '../application/FinishAttemptAtDeadlineCommand.js'
import * as ExamLearner from './ExamLearner.js'

const examLearner = Effect.fnUntraced(function* (drawn: number) {
  const exam = yield* publishExam({ sections: [{ drawn }], passThreshold: 1 })
  const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)
  const { documentId } = exam.sections[0]!

  return { exam, learner, documentId }
})

type ExamLearnerFixture = Effect.Success<ReturnType<typeof examLearner>>

const stateOf = ({ exam, learner }: ExamLearnerFixture, questionId: WrittenQuestionId) =>
  Effect.map(reviewCardOf(learner.userId, exam.pathId, questionId), Option.getOrNull)

const answerAtMinuteTwo = Effect.fnUntraced(function* (
  { learner }: ExamLearnerFixture,
  text: 'A' | 'B',
) {
  const attempt = yield* learner.start()

  yield* ExamLearner.atMinute(2)
  yield* learner.answer(attempt.id, 1, text)

  return { attempt, question: (yield* learner.question(attempt.id, 1))! }
})

const studyQuestion = Effect.fnUntraced(function* ({
  exam,
  learner,
  documentId,
}: ExamLearnerFixture) {
  const [question] = exam.sections[0]!.questions
  const params = { qualificationPathId: exam.pathId }

  const preview = yield* learner.client.Study.GetSessionPreview({
    params,
    query: { documentId },
  })

  const session = yield* learner.client.Study.StartSession({
    params,
    payload: {
      documentId,
      questionCount: preview!.settings.defaultQuestionCount,
      questionSelection: preview!.questionSelection,
    },
  })

  yield* learner.client.Study.SubmitSessionAnswer({
    params: { ...params, sessionId: session.id, position: SessionQuestionPosition.make(1) },
    payload: {
      questionRevisionId: question!.revisionId,
      answerId: question!.answers.find(answer => answer.isCorrect)!.id,
    },
  })

  yield* learner.client.Study.EndSession({ params: { ...params, sessionId: session.id } })
})

integration('what a mock exam teaches the review schedule', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('schedules only the final answers, and only once the exam is finished', () =>
      Effect.gen(function* () {
        const fixture = yield* examLearner(3)
        const { learner, exam, documentId } = fixture
        const attempt = yield* learner.start()

        yield* learner.answer(attempt.id, 1, 'B')
        yield* learner.answer(attempt.id, 1, 'A')
        yield* learner.answer(attempt.id, 2, 'B')

        const [changed, wrong, unanswered] = yield* learner.questions(attempt.id, 3)

        expect(yield* stateOf(fixture, changed!.questionId)).toBeNull()
        expect(yield* questionStatisticsOf(changed!.questionRevisionId)).toEqual([])

        yield* learner.finish(attempt.id)

        expect(yield* stateOf(fixture, changed!.questionId)).toMatchObject({
          scheduleStatus: 'review',
          reps: 1,
          lapses: 0,
          lastReviewAt: Option.some(ExamLearner.minutesIn(0)),
        })
        expect(yield* stateOf(fixture, wrong!.questionId)).toMatchObject({
          scheduleStatus: 'learning',
          reps: 1,
          dueAt: ExamLearner.minutesIn(1),
        })
        expect(yield* stateOf(fixture, unanswered!.questionId)).toBeNull()
        expect(yield* questionStatisticsOf(unanswered!.questionRevisionId)).toEqual([])

        const { document } = (yield* learner.client.Study.GetDocument({
          params: { qualificationPathId: exam.pathId, documentId },
        }))!

        expect(document.completedQuestionCount).toBe(0)
      }),
    )

    it.effect('applies the first exam answer of a study day, then only a wrong one', () =>
      Effect.gen(function* () {
        const fixture = yield* examLearner(1)
        const { learner } = fixture

        const answerAndFinish = Effect.fnUntraced(function* (minute: number, text: 'A' | 'B') {
          yield* ExamLearner.atMinute(minute)

          const attempt = yield* learner.start()

          yield* learner.answer(attempt.id, 1, text)
          yield* learner.finish(attempt.id)

          return (yield* learner.question(attempt.id, 1))!.questionId
        })

        const questionId = yield* answerAndFinish(0, 'A')
        const afterFirst = yield* stateOf(fixture, questionId)

        yield* answerAndFinish(1, 'A')

        expect(yield* stateOf(fixture, questionId)).toEqual(afterFirst)

        yield* answerAndFinish(2, 'B')

        expect(yield* stateOf(fixture, questionId)).toMatchObject({
          reps: 2,
          lapses: 1,
          lastReviewAt: Option.some(ExamLearner.minutesIn(2)),
        })
      }),
    )

    it.effect('counts the answer of a timed-out exam at the time it was given', () =>
      Effect.gen(function* () {
        const fixture = yield* examLearner(1)
        const { attempt, question } = yield* answerAtMinuteTwo(fixture, 'A')

        yield* ExamLearner.atMinute(30)

        expect(yield* fixture.learner.read(attempt.id)).toMatchObject({
          endReason: 'time-expired',
        })
        expect(yield* stateOf(fixture, question.questionId)).toMatchObject({
          scheduleStatus: 'review',
          reps: 1,
          lastReviewAt: Option.some(ExamLearner.minutesIn(2)),
        })
      }),
    )

    it.effect('counts the answers when the deadline job finishes an abandoned tab', () =>
      Effect.gen(function* () {
        const fixture = yield* examLearner(1)
        const { attempt, question } = yield* answerAtMinuteTwo(fixture, 'B')

        yield* ExamLearner.atMinute(30)
        yield* FinishAttemptAtDeadlineCommand.execute({
          attemptId: attempt.id,
          userId: fixture.learner.userId,
          pathId: fixture.exam.pathId,
          deadline: ExamLearner.minutesIn(10),
        })

        expect(yield* stateOf(fixture, question.questionId)).toMatchObject({
          scheduleStatus: 'learning',
          reps: 1,
          dueAt: ExamLearner.minutesIn(3),
        })
      }),
    )

    it.effect.each([
      { finished: 'the same day', minute: 5 },
      { finished: 'the next day', minute: 24 * 60 },
    ])(
      'returns a question answered wrong and studied since to review, finished $finished',
      ({ minute }) =>
        Effect.gen(function* () {
          const fixture = yield* examLearner(1)
          const { attempt, question } = yield* answerAtMinuteTwo(fixture, 'B')

          yield* fixture.learner.pause(attempt.id)
          yield* ExamLearner.atMinute(minute)
          yield* studyQuestion(fixture)

          const studied = yield* stateOf(fixture, question.questionId)

          yield* fixture.learner.finish(attempt.id)

          const returned = yield* stateOf(fixture, question.questionId)

          expect(studied).toMatchObject({ scheduleStatus: 'review', reps: 1 })
          expect(returned).toMatchObject({
            reps: 2,
            lapses: 1,
            lastReviewAt: Option.some(ExamLearner.minutesIn(minute)),
          })
          expect(DateTime.isLessThan(returned!.dueAt, studied!.dueAt)).toBe(true)
          expect(yield* questionStatisticsOf(question.questionRevisionId)).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                mode: 'exam',
                studyDay: studyDayOf(ExamLearner.minutesIn(2)).start,
              }),
            ]),
          )
        }),
    )

    it.effect.each([
      { finished: 'the same day', minute: 5 },
      { finished: 'the next day', minute: 24 * 60 },
    ])(
      'keeps what newer study scheduled after a right exam answer, finished $finished',
      ({ minute }) =>
        Effect.gen(function* () {
          const fixture = yield* examLearner(1)
          const { attempt, question } = yield* answerAtMinuteTwo(fixture, 'A')

          yield* fixture.learner.pause(attempt.id)
          yield* ExamLearner.atMinute(minute)
          yield* studyQuestion(fixture)

          const studied = yield* stateOf(fixture, question.questionId)

          yield* fixture.learner.finish(attempt.id)

          expect(yield* stateOf(fixture, question.questionId)).toEqual(studied)
        }),
    )

    it.effect.each([
      { finished: 'the same day', minute: 5 },
      { finished: 'the next day', minute: 24 * 60 },
    ])(
      'keeps a returned question returned until a later study day, finished $finished',
      ({ minute }) =>
        Effect.gen(function* () {
          const fixture = yield* examLearner(1)
          const { attempt, question } = yield* answerAtMinuteTwo(fixture, 'B')

          yield* fixture.learner.pause(attempt.id)
          yield* ExamLearner.atMinute(minute)
          yield* studyQuestion(fixture)
          yield* fixture.learner.finish(attempt.id)

          const returned = yield* stateOf(fixture, question.questionId)

          yield* ExamLearner.atMinute(minute + 1)
          yield* studyQuestion(fixture)

          expect(yield* stateOf(fixture, question.questionId)).toEqual(returned)

          yield* ExamLearner.atMinute(minute + 24 * 60)
          yield* studyQuestion(fixture)

          expect(yield* stateOf(fixture, question.questionId)).toMatchObject({
            reps: 3,
            lapses: 1,
            lastReviewAt: Option.some(ExamLearner.minutesIn(minute + 24 * 60)),
          })
        }),
    )

    it.effect('reaches XP totals when a timed-out exam is processed, after newer study', () =>
      Effect.gen(function* () {
        const fixture = yield* examLearner(1)

        yield* answerAtMinuteTwo(fixture, 'A')

        const attempt = (yield* fixture.learner.latest())!

        const periods = [
          { kind: 'all_time', key: 'all' },
          { kind: 'week', key: '2026-11-09' },
          { kind: 'month', key: '2026-11-01' },
          { kind: 'exam_session', key: examConfiguration.examSessionId },
        ] as const

        yield* ExamLearner.atMinute(60)
        yield* studyQuestion(fixture)

        const studied = yield* xpTotalsOf(fixture.learner.userId, periods)

        yield* ExamLearner.atMinute(120)
        yield* FinishAttemptAtDeadlineCommand.execute({
          attemptId: attempt.id,
          userId: fixture.learner.userId,
          pathId: fixture.exam.pathId,
          deadline: ExamLearner.minutesIn(10),
        })

        const finished = yield* xpTotalsOf(fixture.learner.userId, periods)

        expect(studied.map(total => total.reachedAt)).toEqual(
          periods.map(() => ExamLearner.minutesIn(60)),
        )
        expect(finished.map(total => total.reachedAt)).toEqual(
          periods.map(() => ExamLearner.minutesIn(120)),
        )
        expect(finished[0]!.total).toBeGreaterThan(studied[0]!.total)
      }),
    )

    it.effect('records nothing for a question withdrawn before the exam is finished', () =>
      Effect.gen(function* () {
        const fixture = yield* examLearner(1)
        const { attempt, question } = yield* answerAtMinuteTwo(fixture, 'A')

        yield* withdrawExamQuestion(question.questionRevisionId)
        yield* fixture.learner.finish(attempt.id)

        expect(yield* stateOf(fixture, question.questionId)).toBeNull()
        expect(yield* questionStatisticsOf(question.questionRevisionId)).toEqual([])
      }),
    )
  })
})
