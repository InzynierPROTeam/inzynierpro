import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Layer } from 'effect'
import { TestClock } from 'effect/testing'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { unansweredExamFeedback } from '../domain/ExamFeedback.js'
import {
  createdAt,
  examSession,
  learnerPath,
  pathId,
  userId,
} from '../testing/SubmissionSamples.js'
import * as GetExamFeedbackQuery from './GetExamFeedbackQuery.js'
import { ExamFeedbackReader } from './ports/ExamFeedbackReader.js'

describe('GetExamFeedbackQuery', () => {
  it.effect('reads the feedback of each exam part the learner has access to', () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(DateTime.toEpochMillis(createdAt))

      expect(yield* GetExamFeedbackQuery.execute({ userId, pathId })).toEqual([
        {
          examPart: 'written',
          examSession,
          isAfterExam: true,
          isDismissed: true,
          isCompleted: false,
          nextStep: 'result',
          answers: unansweredExamFeedback,
        },
      ])
    }).pipe(
      Effect.provide(
        Layer.merge(
          Layer.mock(PreparationAccess)({ require: () => Effect.succeed(learnerPath) }),
          Layer.mock(ExamFeedbackReader)({
            find: () =>
              Effect.succeed([
                {
                  examSessionId: examSession.id,
                  examPart: 'written',
                  answers: unansweredExamFeedback,
                  nextStep: 'result',
                  isCompleted: false,
                  isDismissed: true,
                },
              ]),
          }),
        ),
      ),
    ),
  )
})
