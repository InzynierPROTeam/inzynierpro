import { expect, type Vitest } from '@effect/vitest'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  initialAttemptQuestionVersion,
  inProgressAttempt,
  nextAttemptQuestionVersion,
  submittedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option, type Scope, Struct } from 'effect'

import { MockExamAttemptReader } from '../application/ports/MockExamAttemptReader.js'
import { MockExamAttemptRepository } from '../application/ports/MockExamAttemptRepository.js'
import type { DrawnQuestion } from '../domain/ExamDrawPolicy.js'
import * as ExamScoringPolicy from '../domain/ExamScoringPolicy.js'
import { type AttemptKey, MockExamAttempt } from '../domain/MockExamAttempt.js'

export type ExamSetup = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly goalVersion: UserExamGoalVersion
  readonly blueprintId: ExamBlueprintId
  readonly blueprintVersion: ExamBlueprintVersion
  readonly questions: ReadonlyArray<DrawnQuestion & { readonly correctAnswerId: QuestionAnswerId }>
}

const startedAt = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')
const pausedAt = DateTime.makeUnsafe('2026-11-13T12:02:00.000Z')
const resumedAt = DateTime.makeUnsafe('2026-11-13T12:05:00.000Z')
const answeredAt = DateTime.makeUnsafe('2026-11-13T12:06:00.000Z')
const finishedAt = DateTime.makeUnsafe('2026-11-13T12:07:00.000Z')

const first = AttemptQuestionPosition.make(1)
const second = AttemptQuestionPosition.make(2)
const otherPath = QualificationPathId.make('0190a000-0000-7000-8000-000000000000')

const create = (exam: ExamSetup) =>
  MockExamAttemptRepository.use(mockExamAttemptRepository =>
    mockExamAttemptRepository.create({
      userId: exam.userId,
      pathId: exam.pathId,
      goalVersion: exam.goalVersion,
      blueprintId: exam.blueprintId,
      blueprintVersion: exam.blueprintVersion,
      retryOf: Option.none(),
      status: inProgressAttempt,
      questionVersion: initialAttemptQuestionVersion,
      startedAt,
      questions: exam.questions,
    }),
  ).pipe(Effect.map(attemptId => ({ userId: exam.userId, pathId: exam.pathId, attemptId })))

const lock = (key: AttemptKey) =>
  MockExamAttemptRepository.use(mockExamAttemptRepository => mockExamAttemptRepository.lock(key))

const locked = (key: AttemptKey) => Effect.map(lock(key), Option.getOrThrow)

const fieldsOf = (attempt: MockExamAttempt) => Struct.omit(attempt, ['_tag'])

const questionAt = (key: AttemptKey, position: AttemptQuestionPosition) =>
  MockExamAttemptRepository.use(mockExamAttemptRepository =>
    mockExamAttemptRepository.question(key.attemptId, position),
  ).pipe(Effect.map(Option.getOrThrow))

const unfinishedOf = (exam: ExamSetup) =>
  MockExamAttemptReader.use(mockExamAttemptReader =>
    mockExamAttemptReader.unfinished(exam.userId, exam.pathId),
  ).pipe(Effect.map(Option.map(({ attempt }) => attempt._tag)))

const answerFirstCorrectly = Effect.fnUntraced(function* (exam: ExamSetup, key: AttemptKey) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const question = yield* questionAt(key, first)

  const answered = {
    ...question,
    selectedAnswerId: Option.some(exam.questions[0]!.correctAnswerId),
    answeredAt: Option.some(answeredAt),
    isFlagged: true,
    version: nextAttemptQuestionVersion(question.version),
  }

  yield* mockExamAttemptRepository.saveQuestion(key.attemptId, answered)

  return answered
})

const finish = Effect.fnUntraced(function* (key: AttemptKey) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const attempt = yield* locked(key)

  const finished = MockExamAttempt.cases.Finished.make({
    ...fieldsOf(attempt),
    finishedAt,
    endReason: submittedAttempt,
  })

  const sheet = yield* mockExamAttemptRepository.freezeAnswerSheet(finished)
  const result = ExamScoringPolicy.score(finished, sheet)

  yield* mockExamAttemptRepository.finish(finished, {
    result,
    earnedXp: LearningXp.make(12),
    badges: [],
  })

  return { finished, sheet, result }
})

export const mockExamPortContract = <R, E>(
  it: Vitest.MethodsNonLive<MockExamAttemptReader | MockExamAttemptRepository | R>,
  newExam: Effect.Effect<ExamSetup, E, R | Scope.Scope>,
) => {
  const startedExam = Effect.gen(function* () {
    const exam = yield* newExam

    return { exam, key: yield* create(exam) }
  })

  it.effect('returns the attempt it created, with its questions unanswered', () =>
    Effect.gen(function* () {
      const { exam, key } = yield* startedExam
      const [drawn] = exam.questions

      const attempt = yield* locked(key)

      expect(MockExamAttempt.guards.InProgress(attempt)).toBe(true)
      expect(attempt).toMatchObject({
        id: key.attemptId,
        userId: exam.userId,
        pathId: exam.pathId,
        startedAt,
        retryOf: Option.none(),
        closedPauses: [],
      })
      expect(yield* questionAt(key, first)).toMatchObject({
        questionId: drawn!.questionId,
        questionRevisionId: drawn!.questionRevisionId,
        selectedAnswerId: Option.none(),
        answeredAt: Option.none(),
        isFlagged: false,
        isWithdrawn: false,
        version: initialAttemptQuestionVersion,
      })
      expect((yield* questionAt(key, first)).answers.map(({ id }) => id)).toEqual(drawn!.answerIds)
    }),
  )

  it.effect('hides an attempt from another learner and another path', () =>
    Effect.gen(function* () {
      const { key } = yield* startedExam
      const other = yield* newExam

      expect(yield* lock({ ...key, userId: other.userId })).toEqual(Option.none())
      expect(yield* lock({ ...key, pathId: otherPath })).toEqual(Option.none())
    }),
  )

  it.effect('keeps the pauses through pause, resume and abandonment', () =>
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository
      const { exam, key } = yield* startedExam
      const attempt = fieldsOf(yield* locked(key))
      const paused = MockExamAttempt.cases.Paused.make({ ...attempt, pausedAt })

      yield* mockExamAttemptRepository.save(paused)

      expect(yield* locked(key)).toEqual(paused)
      expect(yield* unfinishedOf(exam)).toEqual(Option.some('Paused'))

      const resumed = MockExamAttempt.cases.InProgress.make({
        ...attempt,
        closedPauses: [{ pausedAt, endedAt: resumedAt }],
      })

      yield* mockExamAttemptRepository.save(resumed)

      expect(yield* locked(key)).toEqual(resumed)

      const abandoned = MockExamAttempt.cases.Abandoned.make({
        ...fieldsOf(resumed),
        abandonedAt: finishedAt,
      })

      yield* mockExamAttemptRepository.save(abandoned)

      expect(yield* locked(key)).toEqual(abandoned)
      expect(yield* unfinishedOf(exam)).toEqual(Option.none())
    }),
  )

  it.effect('freezes the saved answers with their correctness', () =>
    Effect.gen(function* () {
      const { exam, key } = yield* startedExam
      const answered = yield* answerFirstCorrectly(exam, key)

      expect(yield* questionAt(key, first)).toEqual(answered)

      const { sheet } = yield* finish(key)

      expect(sheet.questions.map(question => question.answer)).toEqual([
        Option.some({
          answerId: exam.questions[0]!.correctAnswerId,
          isCorrect: true,
          answeredAt,
        }),
        Option.none(),
      ])
    }),
  )

  it.effect('counts a passed full exam and offers the missed questions of a finished one', () =>
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository
      const { exam, key } = yield* startedExam

      yield* answerFirstCorrectly(exam, key)

      expect(yield* mockExamAttemptRepository.countPassedFullExams(exam.userId, exam.pathId)).toBe(
        0,
      )

      const { finished, result } = yield* finish(key)

      expect(yield* locked(key)).toEqual(finished)
      expect(yield* unfinishedOf(exam)).toEqual(Option.none())
      expect(yield* mockExamAttemptRepository.countPassedFullExams(exam.userId, exam.pathId)).toBe(
        1,
      )
      expect(yield* mockExamAttemptRepository.retrySource(key)).toMatchObject(
        Option.some({
          isFinished: true,
          isRetry: false,
          passed: result.passed,
          hasFinishedRetry: false,
        }),
      )
      expect(
        (yield* mockExamAttemptRepository.retryableQuestions(key.attemptId)).map(
          ({ questionId }) => questionId,
        ),
      ).toEqual([(yield* questionAt(key, second)).questionId])
    }),
  )

  it.effect('deletes the attempts of one learner on one path only', () =>
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository
      const { exam, key } = yield* startedExam
      const other = yield* startedExam

      yield* mockExamAttemptRepository.deletePathAttempts(exam.userId, exam.pathId)

      expect(yield* lock(key)).toEqual(Option.none())
      expect(Option.isSome(yield* lock(other.key))).toBe(true)
    }),
  )
}
