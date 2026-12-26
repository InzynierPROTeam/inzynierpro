import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
  firstExamBlueprintVersion,
  noExamBlueprint,
  tooFewExamQuestions,
  type MockExamUnavailableReason,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  MockExamAttemptId,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { MockExamUnavailable } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { settlementOperations, settlementServices } from '../testing/SettlementStubs.js'
import { AttemptDeadlineScheduler } from './ports/AttemptDeadlineScheduler.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'
import {
  MockExamAttemptRepository,
  type NewMockExamAttempt,
} from './ports/MockExamAttemptRepository.js'
import * as StartAttemptCommand from './StartAttemptCommand.js'

const { userId, pathId } = AttemptFixtures.attemptKey
const expiry = `finish ${timeExpiredAttempt}`
const drawnId = MockExamAttemptId.make(AttemptFixtures.uuid(800))

const blueprint = {
  id: ExamBlueprintId.make(AttemptFixtures.uuid(4)),
  version: firstExamBlueprintVersion,
  durationMinutes: ExamDurationMinutes.make(25),
  passThreshold: QuestionCount.make(1),
  sections: [
    {
      position: ExamSectionPosition.make(1),
      name: ExamSectionName.make('Law'),
      questionCount: QuestionCount.make(1),
      documents: [],
    },
  ],
}

const candidate = {
  section: ExamSectionPosition.make(1),
  questionId: WrittenQuestionId.make(AttemptFixtures.uuid(400)),
  questionRevisionId: QuestionRevisionId.make(AttemptFixtures.uuid(500)),
}

type Exam = {
  readonly unfinished?: ReadonlyArray<MockExamAttempt>
  readonly blueprint?: Option.Option<typeof blueprint>
  readonly candidates?: ReadonlyArray<typeof candidate>
}

const examWith = ({
  unfinished = [],
  blueprint: assigned = Option.some(blueprint),
  candidates = [candidate],
}: Exam) => {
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
        journal
          .note('look for unfinished')
          .pipe(
            Effect.map(() =>
              Option.map(Option.fromUndefinedOr(readings.shift()), AttemptFixtures.summaryOf),
            ),
          ),
    }),
    Layer.mock(ExamBlueprintReader)({
      assignedTo: () => Effect.succeed(assigned),
      candidates: () => Effect.succeed(candidates),
      answerIds: () => Effect.succeed([]),
    }),
    Layer.mock(MockExamAttemptRepository)({
      ...settlementOperations(journal),
      lock: () => Effect.succeedSome(AttemptFixtures.inProgress),
      create: attempt =>
        journal.note('create').pipe(
          Effect.map(() => {
            created.push(attempt)

            return drawnId
          }),
        ),
    }),
    Layer.mock(AttemptDeadlineScheduler)({ schedule: () => journal.note('schedule') }),
  )

  const start = StartAttemptCommand.execute({ userId, pathId }).pipe(Effect.provide(layer))

  return { journal, created, start }
}

const opening = ['look for unfinished', 'begin', 'lock user', 'lock assignment']

describe('StartAttemptCommand', () => {
  it.effect('draws an exam for the goal of the path and schedules it, all under the lock', () =>
    Effect.gen(function* () {
      const { journal, created, start } = examWith({})

      yield* AttemptFixtures.atMinute(0)

      expect((yield* start).attempt.id).toBe(drawnId)
      expect(journal.entries).toEqual([
        ...opening,
        'look for unfinished',
        'create',
        'schedule',
        'read view',
        'commit',
      ])
      expect(created).toMatchObject([
        {
          userId,
          pathId,
          goalVersion: LearnerPathFixtures.learnerPath().goal.version,
          blueprintId: blueprint.id,
          blueprintVersion: blueprint.version,
          retryOf: Option.none(),
          questions: [candidate],
        },
      ])
    }),
  )

  it.effect.each([
    { state: 'running', attempt: AttemptFixtures.inProgress },
    { state: 'paused', attempt: AttemptFixtures.pausedAt(2) },
  ])('gives the $state attempt instead of drawing another', ({ attempt }) =>
    Effect.gen(function* () {
      const { created, start } = examWith({ unfinished: [attempt, attempt] })

      yield* AttemptFixtures.atMinute(5)

      expect((yield* start).attempt.id).toBe(attempt.id)
      expect(created).toEqual([])
    }),
  )

  it.effect('finishes an expired attempt before it draws the next one', () =>
    Effect.gen(function* () {
      const { journal, start } = examWith({ unfinished: [AttemptFixtures.inProgress] })

      yield* AttemptFixtures.atMinute(11)

      expect((yield* start).attempt.id).toBe(drawnId)
      expect(journal.entries).toContain(expiry)
      expect(journal.entries.indexOf(expiry)).toBeLessThan(journal.entries.indexOf('create'))
    }),
  )

  it.effect('starts over when the attempt runs out between expiry and the lock', () =>
    Effect.gen(function* () {
      const { journal, start } = examWith({
        unfinished: [
          AttemptFixtures.pausedAt(2),
          AttemptFixtures.inProgress,
          AttemptFixtures.inProgress,
        ],
      })

      yield* AttemptFixtures.atMinute(11)

      expect((yield* start).attempt.id).toBe(drawnId)
      expect(journal.entries.filter(entry => entry === 'look for unfinished')).toHaveLength(4)
      expect(journal.entries).toContain(expiry)
    }),
  )

  it.effect.each<{
    readonly lacking: string
    readonly exam: Exam
    readonly reason: MockExamUnavailableReason
  }>([
    {
      lacking: 'a blueprint',
      exam: { blueprint: Option.none() },
      reason: noExamBlueprint,
    },
    {
      lacking: 'enough questions',
      exam: { candidates: [] },
      reason: tooFewExamQuestions,
    },
  ])('cannot start without $lacking', ({ exam, reason }) =>
    Effect.gen(function* () {
      const { journal, start } = examWith(exam)

      expect(yield* Effect.flip(start)).toEqual(new MockExamUnavailable({ reason }))
      expect(journal.entries.at(-1)).toBe('rollback')
    }),
  )

  it.effect('starts nothing for a learner without access to the path', () =>
    Effect.gen(function* () {
      const journal = makeJournal()

      const failure = yield* Effect.flip(
        StartAttemptCommand.execute({ userId, pathId }).pipe(
          Effect.provide(
            Layer.mergeAll(
              journal.transaction,
              settlementServices(journal),
              Layer.mock(MockExamAttemptReader)({}),
              Layer.mock(ExamBlueprintReader)({}),
              Layer.mock(MockExamAttemptRepository)({}),
              Layer.mock(AttemptDeadlineScheduler)({}),
            ).pipe(Layer.merge(LearnerPathFixtures.unassignedPath)),
          ),
        ),
      )

      expect(failure).toEqual(new PathPermissionDenied())
      expect(journal.entries).toEqual([])
    }),
  )
})
