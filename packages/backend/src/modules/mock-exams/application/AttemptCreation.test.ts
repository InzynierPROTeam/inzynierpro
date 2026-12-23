import { describe, expect, it } from '@effect/vitest'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  initialAttemptQuestionVersion,
  inProgressAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, Duration, Effect, Layer, Order } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { createAttempt } from './AttemptCreation.js'
import { type AttemptDeadline, AttemptDeadlineScheduler } from './ports/AttemptDeadlineScheduler.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import {
  MockExamAttemptRepository,
  type NewMockExamAttempt,
} from './ports/MockExamAttemptRepository.js'

const {
  id: _id,
  startedAt: _startedAt,
  duration,
  closedPauses: _pauses,
  ...origin
} = AttemptFixtures.attemptFields

const drawn = [1, 2].map(number => ({
  section: ExamSectionPosition.make(1),
  questionId: WrittenQuestionId.make(AttemptFixtures.uuid(400 + number)),
  questionRevisionId: QuestionRevisionId.make(AttemptFixtures.uuid(500 + number)),
}))

const optionsOf = (number: number) =>
  [1, 2, 3].map(option => AttemptFixtures.answerId(number * 10 + option))

const answers = drawn.flatMap((question, index) =>
  optionsOf(index + 1).map(answerId => ({
    questionRevisionId: question.questionRevisionId,
    answerId,
  })),
)

describe('AttemptCreation', () => {
  it.effect('stores a running attempt started now and schedules its deadline', () => {
    const journal = makeJournal()
    const created: Array<NewMockExamAttempt> = []
    const scheduled: Array<AttemptDeadline> = []

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(2)

      const attemptId = yield* createAttempt(origin, duration, drawn)

      const { questions, ...attempt } = created[0]!

      expect(attemptId).toBe(AttemptFixtures.attemptFields.id)
      expect(journal.entries).toEqual(['create', 'schedule'])
      expect(attempt).toEqual({
        ...origin,
        status: inProgressAttempt,
        questionVersion: initialAttemptQuestionVersion,
        startedAt: AttemptFixtures.minutesIn(2),
      })
      expect(
        questions.map(({ answerIds, ...question }) => ({
          ...question,
          answerIds: Arr.sort(answerIds, Order.String),
        })),
      ).toEqual(drawn.map((question, index) => ({ ...question, answerIds: optionsOf(index + 1) })))
      expect(scheduled).toEqual([
        {
          attemptId,
          userId: origin.userId,
          pathId: origin.pathId,
          deadline: AttemptFixtures.minutesIn(2 + Duration.toMinutes(duration)),
        },
      ])
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(ExamBlueprintReader)({ answerIds: () => Effect.succeed(answers) }),
          Layer.mock(MockExamAttemptRepository)({
            create: attempt =>
              journal.note('create').pipe(
                Effect.map(() => {
                  created.push(attempt)

                  return AttemptFixtures.attemptFields.id
                }),
              ),
          }),
          Layer.succeed(AttemptDeadlineScheduler, {
            schedule: deadline =>
              journal.note('schedule').pipe(Effect.map(() => void scheduled.push(deadline))),
          }),
        ),
      ),
    )
  })
})
