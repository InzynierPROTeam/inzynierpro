import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { ExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'
import { LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { unansweredExamFeedback } from '../domain/ExamFeedback.js'
import { ExamFeedbackSessionNotCurrent } from '../domain/SubmissionErrors.js'
import {
  createdAt,
  examSession,
  learnerPath,
  pathId,
  userId,
  uuid,
} from '../testing/SubmissionSamples.js'
import { ExamFeedbackRepository } from './ports/ExamFeedbackRepository.js'
import * as SaveExamFeedbackCommand from './SaveExamFeedbackCommand.js'

const input = {
  userId,
  pathId,
  examSessionId: examSession.id,
  examPart: 'written',
  answers: unansweredExamFeedback,
} as const

const saving = (step: ExamFeedbackStep, sessionId = examSession.id, at = createdAt) =>
  Effect.gen(function* () {
    const journal = makeJournal()

    yield* TestClock.setTime(DateTime.toEpochMillis(at))

    const result = yield* SaveExamFeedbackCommand.execute({
      ...input,
      examSessionId: sessionId,
      step,
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          journal.transaction,
          Layer.mock(UserLocks)({ lockUser: () => journal.note('lock user') }),
          Layer.mock(PreparationAccess)({ require: () => Effect.succeed(learnerPath) }),
          Layer.mock(ExamFeedbackRepository)({
            save: (_key, answers, { nextStep, completedAt }) =>
              journal.note(`save ${nextStep}`).pipe(
                Effect.as({
                  examSessionId: examSession.id,
                  examPart: 'written',
                  answers,
                  nextStep,
                  isCompleted: Option.isSome(completedAt),
                  isDismissed: false,
                }),
              ),
          }),
          Layer.mock(LearningRewards)({
            record: ({ achievements }) =>
              journal
                .note(`reward ${achievements.length}`)
                .pipe(Effect.as({ earnedXp: LearningXp.make(0), rewards: noRewards })),
          }),
        ),
      ),
      Effect.result,
    )

    return { result, entries: journal.entries }
  })

describe('SaveExamFeedbackCommand', () => {
  it.effect('saves a step under the user lock and moves to the next one', () =>
    Effect.gen(function* () {
      const { entries } = yield* saving('result')

      expect(entries).toEqual(['begin', 'lock user', 'save difficulty', 'commit'])
    }),
  )

  it.effect('rewards the last step given after the exam', () =>
    Effect.gen(function* () {
      const { entries, result } = yield* saving('opinion')

      expect(entries).toEqual(['begin', 'lock user', 'save result', 'reward 1', 'commit'])
      expect(result).toMatchObject({ success: { feedback: { isCompleted: true } } })
    }),
  )

  it.effect('gives no reward for feedback finished before the exam', () =>
    Effect.gen(function* () {
      const beforeExam = DateTime.makeUnsafe('2026-01-01T00:00:00.000Z')
      const { entries, result } = yield* saving('opinion', examSession.id, beforeExam)

      expect(entries).toEqual(['begin', 'lock user', 'save result', 'commit'])
      expect(result).toMatchObject({ success: { feedback: { isCompleted: true } } })
    }),
  )

  it.effect('saves nothing for a session that is not the current goal', () =>
    Effect.gen(function* () {
      const { entries, result } = yield* saving('result', ExamSessionId.make(uuid(99)))

      expect(entries).toEqual(['begin', 'lock user', 'rollback'])
      expect(result).toMatchObject({ failure: new ExamFeedbackSessionNotCurrent() })
    }),
  )
})
