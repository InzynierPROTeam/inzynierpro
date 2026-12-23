import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as ExamScoringPolicy from '../domain/ExamScoringPolicy.js'
import * as AnswerSheetFixtures from '../testing/AnswerSheetFixtures.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { readAttemptView, readStoredAttemptView } from './AttemptView.js'
import { type AttemptDetails, MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const reading = (details: Option.Option<AttemptDetails>) =>
  Layer.mock(MockExamAttemptReader)({
    details: () => Effect.succeed(details),
    retryQuestionCount: () => Effect.succeed(QuestionCount.make(2)),
  })

const failedExam = {
  ...AttemptFixtures.detailsOf(AttemptFixtures.finished),
  result: Option.some(
    ExamScoringPolicy.score(
      AttemptFixtures.finished,
      AnswerSheetFixtures.answerSheet(2, ['wrong', 'wrong']),
    ),
  ),
}

const viewOf = (details: AttemptDetails) =>
  readAttemptView(AttemptFixtures.attemptKey).pipe(
    Effect.map(Option.getOrThrow),
    Effect.provide(reading(Option.some(details))),
  )

describe('AttemptView', () => {
  it.effect('shows a running attempt with the server time, its deadline and threshold', () =>
    Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(3)

      const details = AttemptFixtures.detailsOf(AttemptFixtures.inProgress)

      expect(yield* viewOf(details)).toEqual({
        ...details,
        retryQuestionCount: 0,
        serverTime: AttemptFixtures.minutesIn(3),
        deadline: AttemptFixtures.minutesIn(10),
        passThreshold: 1,
      })
    }),
  )

  it.effect('counts the questions of a retry only where one is on offer', () =>
    Effect.gen(function* () {
      const views = yield* Effect.all([
        viewOf(failedExam),
        viewOf({ ...failedExam, hasFinishedRetry: true }),
      ])

      expect(views.map(view => view.retryQuestionCount)).toEqual([2, 0])
    }),
  )

  it.effect('asks a retry to answer every one of its questions', () =>
    Effect.gen(function* () {
      const retry = {
        ...AttemptFixtures.inProgress,
        retryOf: Option.some(MockExamAttemptId.make(AttemptFixtures.uuid(9))),
      }

      expect((yield* viewOf(AttemptFixtures.detailsOf(retry))).passThreshold).toBe(2)
    }),
  )

  it.effect('gives nothing for an unknown attempt', () =>
    Effect.gen(function* () {
      const view = yield* readAttemptView(AttemptFixtures.attemptKey)

      expect(view).toEqual(Option.none())
    }).pipe(Effect.provide(reading(Option.none()))),
  )

  it.effect('treats a stored attempt that cannot be read back as a storage failure', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(readStoredAttemptView(AttemptFixtures.attemptKey))

      expect(failure).toBeInstanceOf(InfrastructureError)
    }).pipe(Effect.provide(reading(Option.none()))),
  )
})
