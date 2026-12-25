import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DateTime, Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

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
import * as DismissExamFeedbackCommand from './DismissExamFeedbackCommand.js'
import { ExamFeedbackRepository } from './ports/ExamFeedbackRepository.js'

const key = { userId, pathId, examSessionId: examSession.id, examPart: 'written' } as const

const openPath = Layer.mock(PreparationAccess)({ require: () => Effect.succeed(learnerPath) })

describe('DismissExamFeedbackCommand', () => {
  it.effect('dismisses the feedback of the current session now', () =>
    Effect.gen(function* () {
      const dismissed = yield* Ref.make<ReadonlyArray<unknown>>([])

      yield* TestClock.setTime(DateTime.toEpochMillis(createdAt))

      const feedback = yield* DismissExamFeedbackCommand.execute(key).pipe(
        Effect.provide(
          Layer.merge(
            openPath,
            Layer.mock(ExamFeedbackRepository)({
              dismiss: (dismissedKey, at) =>
                Ref.update(dismissed, seen => [...seen, { dismissedKey, at }]).pipe(
                  Effect.as({
                    examSessionId: examSession.id,
                    examPart: 'written',
                    answers: unansweredExamFeedback,
                    nextStep: 'result',
                    isCompleted: false,
                    isDismissed: true,
                  }),
                ),
            }),
          ),
        ),
      )

      expect(feedback.isDismissed).toBe(true)
      expect(yield* Ref.get(dismissed)).toEqual([{ dismissedKey: key, at: createdAt }])
    }),
  )

  it.effect('refuses a session that is not the current goal', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        DismissExamFeedbackCommand.execute({ ...key, examSessionId: ExamSessionId.make(uuid(99)) }),
      )

      expect(failure).toEqual(new ExamFeedbackSessionNotCurrent())
    }).pipe(Effect.provide(Layer.merge(openPath, Layer.mock(ExamFeedbackRepository)({})))),
  )
})
