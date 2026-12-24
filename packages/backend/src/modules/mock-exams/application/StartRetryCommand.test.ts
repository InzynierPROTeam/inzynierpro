import { describe, expect, it } from '@effect/vitest'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  anotherAttemptInProgress,
  MockExamAttemptId,
  noRetryQuestions,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Duration, Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { MockExamRetryUnavailable } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { settlementOperations, settlementServices } from '../testing/SettlementStubs.js'
import { AttemptDeadlineScheduler } from './ports/AttemptDeadlineScheduler.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'
import {
  MockExamAttemptRepository,
  type NewMockExamAttempt,
  type RetrySource,
} from './ports/MockExamAttemptRepository.js'
import * as StartRetryCommand from './StartRetryCommand.js'

const source = {
  ...AttemptFixtures.attemptKey,
  attemptId: MockExamAttemptId.make(AttemptFixtures.uuid(9)),
}

const createdId = MockExamAttemptId.make(AttemptFixtures.uuid(800))

const retryOfSource = MockExamAttempt.cases.InProgress.make({
  ...AttemptFixtures.attemptFields,
  retryOf: Option.some(source.attemptId),
})

const failedExam: RetrySource = {
  blueprintId: AttemptFixtures.attemptFields.blueprintId,
  blueprintVersion: AttemptFixtures.attemptFields.blueprintVersion,
  duration: Duration.minutes(25),
  isFinished: true,
  isRetry: false,
  passed: Option.some(false),
  hasFinishedRetry: false,
}

const missed = {
  section: ExamSectionPosition.make(1),
  questionId: WrittenQuestionId.make(AttemptFixtures.uuid(400)),
  questionRevisionId: QuestionRevisionId.make(AttemptFixtures.uuid(500)),
}

type Situation = {
  readonly unfinished?: ReadonlyArray<MockExamAttempt>
  readonly retrySource?: Option.Option<RetrySource>
  readonly questions?: ReadonlyArray<typeof missed>
}

const retrying = ({
  unfinished = [],
  retrySource = Option.some(failedExam),
  questions = [missed],
}: Situation) => {
  const journal = makeJournal()
  const created: Array<NewMockExamAttempt> = []
  const readings = [...unfinished]

  const layer = Layer.mergeAll(
    journal.transaction,
    settlementServices(journal),
    Layer.mock(MockExamAttemptReader)({
      details: ({ attemptId }) =>
        journal
          .note('read view')
          .pipe(
            Effect.as(
              Option.some(
                AttemptFixtures.detailsOf({ ...AttemptFixtures.inProgress, id: attemptId }),
              ),
            ),
          ),
      unfinished: () =>
        Effect.sync(() =>
          Option.map(Option.fromUndefinedOr(readings.shift()), AttemptFixtures.summaryOf),
        ),
    }),
    Layer.mock(ExamBlueprintReader)({ answerIds: () => Effect.succeed([]) }),
    Layer.mock(MockExamAttemptRepository)({
      ...settlementOperations(journal),
      lock: () => Effect.succeedSome(retryOfSource),
      retrySource: () => Effect.succeed(retrySource),
      retryableQuestions: () => Effect.succeed(questions),
      create: attempt =>
        Effect.sync(() => {
          created.push(attempt)

          return createdId
        }),
    }),
    Layer.mock(AttemptDeadlineScheduler)({
      schedule: ({ deadline }) => journal.note(`schedule ${String(deadline.epochMilliseconds)}`),
    }),
  )

  const retry = StartRetryCommand.execute(source).pipe(Effect.provide(layer))

  return { journal, created, retry }
}

describe('StartRetryCommand', () => {
  it.effect('creates an attempt over the missed questions, on the clock of the source', () =>
    Effect.gen(function* () {
      const { journal, created, retry } = retrying({})

      yield* AttemptFixtures.atMinute(0)

      expect((yield* retry).attempt.id).toBe(createdId)
      expect(created).toMatchObject([
        {
          goalVersion: LearnerPathFixtures.learnerPath().goal.version,
          blueprintId: failedExam.blueprintId,
          blueprintVersion: failedExam.blueprintVersion,
          retryOf: Option.some(source.attemptId),
          questions: [missed],
        },
      ])
      expect(journal.entries).toContain(
        `schedule ${String(AttemptFixtures.minutesIn(25).epochMilliseconds)}`,
      )
    }),
  )

  it.effect.each([
    { retry: 'still running', minute: 5 },
    { retry: 'that has just run out', minute: 11 },
  ])('gives the retry of the same source $retry instead of another', ({ minute }) =>
    Effect.gen(function* () {
      const unfinished = minute < 10 ? [retryOfSource, retryOfSource] : [retryOfSource]
      const { created, retry } = retrying({ unfinished })

      yield* AttemptFixtures.atMinute(minute)

      expect((yield* retry).attempt.id).toBe(retryOfSource.id)
      expect(created).toEqual([])
    }),
  )

  it.effect('refuses a retry while another attempt is unfinished', () =>
    Effect.gen(function* () {
      const { retry } = retrying({
        unfinished: [AttemptFixtures.inProgress, AttemptFixtures.inProgress],
      })

      yield* AttemptFixtures.atMinute(5)

      expect(yield* Effect.flip(retry)).toEqual(
        new MockExamRetryUnavailable({ reason: anotherAttemptInProgress }),
      )
    }),
  )

  it.effect.each([
    { source: 'unknown', situation: { retrySource: Option.none() } },
    {
      source: 'passed',
      situation: { retrySource: Option.some({ ...failedExam, passed: Option.some(true) }) },
    },
    { source: 'left without questions to ask', situation: { questions: [] } },
  ])('has nothing to retry when the source is $source', ({ situation }) =>
    Effect.gen(function* () {
      const { created, retry } = retrying(situation)

      expect(yield* Effect.flip(retry)).toEqual(
        new MockExamRetryUnavailable({ reason: noRetryQuestions }),
      )
      expect(created).toEqual([])
    }),
  )
})
