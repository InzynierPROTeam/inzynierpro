import { expect } from '@effect/vitest'
import {
  AttemptQuestionConflict,
  AttemptQuestionNotFound,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
  MockExamAttemptPaused,
} from '@inzpro/api-contracts/modules/mock-exams/errors'
import {
  AttemptQuestionPosition,
  initialAttemptQuestionVersion,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Option, Result } from 'effect'
import { mockExamAttemptQuestions } from '~backend/database/tables/mock-exams.js'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'
import {
  archiveExamPath,
  examRuntime,
  publishExam,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { lockTableWrites, overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { reviewCardOf } from '~backend/testing/WrittenStudyStatements.js'

import * as FinishAttemptCommand from '../application/FinishAttemptCommand.js'
import * as FlagAttemptQuestionCommand from '../application/FlagAttemptQuestionCommand.js'
import * as SaveAttemptDraftCommand from '../application/SaveAttemptDraftCommand.js'
import {
  AttemptQuestionConflict as SaveConflict,
  MockExamAttemptNotInProgress,
} from '../domain/MockExamErrors.js'
import * as ExamLearner from './ExamLearner.js'

const first = AttemptQuestionPosition.make(1)

const startedExam = Effect.fnUntraced(function* (questionCount: number = 2) {
  const exam = yield* publishExam({ sections: [{ drawn: questionCount }], passThreshold: 1 })
  const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)
  const attempt = yield* learner.start()
  const question = (yield* learner.question(attempt.id, 1))!
  const key = { userId: learner.userId, pathId: exam.pathId, attemptId: attempt.id }

  return { learner, attempt, question, key }
})

integration('the draft answers of a mock exam', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('starts every question unanswered and saves any number of changes', () =>
      Effect.gen(function* () {
        const { learner, attempt, question } = yield* startedExam()

        expect(question).toMatchObject({ selectedAnswerId: null, isFlagged: false, version: 1 })

        const saved = yield* learner.answer(attempt.id, 1, 'A')
        const changed = yield* learner.answer(attempt.id, 1, 'B')

        expect([saved.version, changed.version]).toEqual([2, 3])
        expect(yield* learner.question(attempt.id, 1)).toEqual(changed)
      }),
    )

    it.effect('refuses a stale write with the current question and accepts a repeated one', () =>
      Effect.gen(function* () {
        const { learner, attempt, question } = yield* startedExam()
        const [chosen, other] = question.answers
        const write = { answerId: chosen!.id, expectedVersion: initialAttemptQuestionVersion }
        const saved = yield* learner.save(attempt.id, 1, write)

        const refused = yield* Effect.flip(
          learner.save(attempt.id, 1, { ...write, answerId: other!.id }),
        )

        expect(refused).toMatchObject(new AttemptQuestionConflict({ question: saved }))
        expect(yield* learner.save(attempt.id, 1, write)).toEqual(saved)
      }),
    )

    it.effect('saves a flag without a version, so an answer on the way stays valid', () =>
      Effect.gen(function* () {
        const { learner, attempt, question } = yield* startedExam(3)

        yield* learner.flag(attempt.id, 1, true)

        const saved = yield* learner.save(attempt.id, 1, {
          answerId: question.answers[0]!.id,
          expectedVersion: question.version,
        })

        expect(saved).toMatchObject({ isFlagged: true, version: 2 })

        yield* learner.flag(attempt.id, 2, true)
        yield* learner.flag(attempt.id, 3, true)
        yield* learner.flag(attempt.id, 3, false)

        expect((yield* learner.read(attempt.id))?.questions).toEqual([
          { position: 1, isAnswered: true, isFlagged: true },
          { position: 2, isAnswered: false, isFlagged: true },
          { position: 3, isAnswered: false, isFlagged: false },
        ])
      }),
    )

    it.effect('refuses an answer of another question and one to a withdrawn question', () =>
      Effect.gen(function* () {
        const { learner, attempt, question } = yield* startedExam()
        const second = (yield* learner.question(attempt.id, 2))!

        const foreign = yield* Effect.flip(
          learner.save(attempt.id, 1, {
            answerId: second.answers[0]!.id,
            expectedVersion: initialAttemptQuestionVersion,
          }),
        )

        expect(foreign).toMatchObject(new InvalidAttemptAnswer())

        yield* withdrawExamQuestion(question.questionRevisionId)

        const withdrawn = yield* Effect.flip(learner.answer(attempt.id, 1, 'A'))

        expect(withdrawn).toMatchObject(new AttemptQuestionWithdrawn())
        expect(yield* learner.question(attempt.id, 1)).toMatchObject({
          isWithdrawn: true,
          selectedAnswerId: null,
          version: 1,
        })
      }),
    )

    it.effect('finds no question of another account or beyond the last position', () =>
      Effect.gen(function* () {
        const { learner, attempt, question } = yield* startedExam(1)
        const stranger = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), learner.pathId)

        const write = {
          answerId: question.answers[0]!.id,
          expectedVersion: question.version,
        }

        const refusals = yield* Effect.all([
          Effect.flip(learner.save(attempt.id, 2, write)),
          Effect.flip(stranger.save(attempt.id, 1, write)),
          Effect.flip(stranger.flag(attempt.id, 1, true)),
        ])

        expect(refusals).toMatchObject(refusals.map(() => new AttemptQuestionNotFound()))
      }),
    )

    it.effect('hides the question and refuses every write while paused', () =>
      Effect.gen(function* () {
        const { learner, attempt, question } = yield* startedExam()

        yield* learner.pause(attempt.id)

        const refusals = yield* Effect.all([
          Effect.flip(learner.question(attempt.id, 1)),
          Effect.flip(
            learner.save(attempt.id, 1, {
              answerId: question.answers[0]!.id,
              expectedVersion: question.version,
            }),
          ),
          Effect.flip(learner.flag(attempt.id, 1, true)),
        ])

        expect(refusals).toMatchObject(refusals.map(() => new MockExamAttemptPaused()))
        expect((yield* learner.read(attempt.id))?.questions[0]).toMatchObject({
          isAnswered: false,
          isFlagged: false,
        })
      }),
    )

    it.effect('accepts one of two saves made from the same version', () =>
      Effect.gen(function* () {
        const { learner, attempt, question, key } = yield* startedExam(1)
        const [chosen, other] = question.answers

        const save = (answer: NonNullable<typeof chosen>) =>
          SaveAttemptDraftCommand.execute({
            ...key,
            position: first,
            answerId: answer.id,
            expectedVersion: question.version,
          })

        const [saved, refused] = yield* overlap(save(chosen!), Effect.result(save(other!)))

        expect(refused).toEqual(Result.fail(new SaveConflict({ current: saved })))
        expect(yield* learner.question(attempt.id, 1)).toMatchObject({
          selectedAnswerId: chosen!.id,
          version: 2,
        })
      }),
    )

    it.effect.each(['the flag', 'the answer'] as const)(
      'keeps both a flag and an answer changed at once, with %s asked first',
      asked =>
        Effect.gen(function* () {
          const { learner, attempt, question, key } = yield* startedExam(1)
          const chosen = question.answers[0]!

          const flag = FlagAttemptQuestionCommand.execute({
            ...key,
            position: first,
            isFlagged: true,
          })

          const save = SaveAttemptDraftCommand.execute({
            ...key,
            position: first,
            answerId: chosen.id,
            expectedVersion: question.version,
          })

          const [ahead, behind] = asked === 'the flag' ? [flag, save] : [save, flag]

          yield* overlapInTurn(lockTableWrites(mockExamAttemptQuestions), ahead, behind)

          expect(yield* learner.question(attempt.id, 1)).toMatchObject({
            selectedAnswerId: chosen.id,
            isFlagged: true,
          })
        }),
    )

    it.effect('gives no XP, streak progress or review state for a draft', () =>
      Effect.gen(function* () {
        const { learner, attempt, question, key } = yield* startedExam(1)

        yield* learner.answer(attempt.id, 1, 'A')

        const rewards = Effect.all({
          xp: Effect.map(learner.client.LearningXp.GetLearningXp(), ({ total }) => total),
          answersToday: Effect.map(
            learner.client.Streak.GetStreak(),
            streak => streak.todayAnswerCount,
          ),
          isScheduled: Effect.map(
            reviewCardOf(learner.userId, key.pathId, question.questionId),
            Option.isSome,
          ),
        })

        expect(yield* rewards).toEqual({ xp: 0, answersToday: 0, isScheduled: false })

        yield* learner.finish(attempt.id)

        const earned = yield* rewards

        expect(earned.xp).toBeGreaterThan(0)
        expect(earned).toMatchObject({ answersToday: 1, isScheduled: true })
      }),
    )

    it.effect('counts an answer whose save began before the exam was finished', () =>
      Effect.gen(function* () {
        const { learner, attempt, question, key } = yield* startedExam(1)

        yield* overlap(
          SaveAttemptDraftCommand.execute({
            ...key,
            position: first,
            answerId: question.answers.find(answer => answer.text === 'A')!.id,
            expectedVersion: question.version,
          }),
          FinishAttemptCommand.execute(key),
        )

        expect((yield* learner.read(attempt.id))?.result).toMatchObject({ correct: 1 })
      }),
    )

    it.effect('refuses a save that waited for the exam to finish', () =>
      Effect.gen(function* () {
        const { learner, attempt, question, key } = yield* startedExam(1)

        const [, saved] = yield* overlap(
          FinishAttemptCommand.execute(key),
          Effect.result(
            SaveAttemptDraftCommand.execute({
              ...key,
              position: first,
              answerId: question.answers[0]!.id,
              expectedVersion: question.version,
            }),
          ),
        )

        expect(saved).toEqual(Result.fail(new MockExamAttemptNotInProgress()))
        expect((yield* learner.read(attempt.id))?.result).toMatchObject({ unanswered: 1 })
      }),
    )

    it.effect('refuses a save that waited for the path to be archived', () =>
      Effect.gen(function* () {
        const { learner, question, key } = yield* startedExam(1)

        const [, saved] = yield* overlap(
          archiveExamPath(learner.userId, key.pathId),
          Effect.result(
            SaveAttemptDraftCommand.execute({
              ...key,
              position: first,
              answerId: question.answers[0]!.id,
              expectedVersion: question.version,
            }),
          ),
        )

        expect(saved).toEqual(Result.fail(new PathPermissionDenied()))
      }),
    )
  })
})
