import { expect } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DeclaredExamResult } from '@inzpro/domain/modules/submissions/exam-feedback'
import { Effect, Option, Schema } from 'effect'
import { examConfiguration, examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ExamFeedbackReader } from '../../application/ports/ExamFeedbackReader.js'
import { ExamFeedbackRepository } from '../../application/ports/ExamFeedbackRepository.js'
import { unansweredExamFeedback } from '../../domain/ExamFeedback.js'
import * as SubmissionFixtures from '../../testing/SubmissionFixtures.js'

const examSessionId = ExamSessionId.make(examConfiguration.examSessionId)

const passed = Schema.decodeSync(DeclaredExamResult)('passed')

const newKey = Effect.gen(function* () {
  return {
    userId: yield* SubmissionFixtures.newAccount,
    pathId: yield* pathOf(examConfiguration),
    examSessionId,
    examPart: 'written' as const,
  }
})

integration('SqlExamFeedbackRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('keeps one feedback per exam part and the first completion', () =>
      Effect.gen(function* () {
        const examFeedbackRepository = yield* ExamFeedbackRepository
        const examFeedbackReader = yield* ExamFeedbackReader
        const key = yield* newKey
        const answers = { ...unansweredExamFeedback, declaredResult: Option.some(passed) }

        const first = yield* examFeedbackRepository.save(key, unansweredExamFeedback, {
          nextStep: 'result',
          completedAt: Option.none(),
        })

        const completed = yield* examFeedbackRepository.save(key, answers, {
          nextStep: 'opinion',
          completedAt: Option.some(SubmissionFixtures.sentAt(1)),
        })

        const edited = yield* examFeedbackRepository.save(key, unansweredExamFeedback, {
          nextStep: 'opinion',
          completedAt: Option.none(),
        })

        expect(first).toMatchObject({ isCompleted: false, isDismissed: false, nextStep: 'result' })
        expect(completed).toMatchObject({ isCompleted: true, answers })
        expect(edited).toMatchObject({ isCompleted: true, answers: unansweredExamFeedback })
        expect(yield* examFeedbackReader.find(key.userId, key.pathId, examSessionId)).toEqual([
          edited,
        ])
      }),
    )

    it.effect('dismisses without touching the answers and forgets only that learner', () =>
      Effect.gen(function* () {
        const examFeedbackRepository = yield* ExamFeedbackRepository
        const examFeedbackReader = yield* ExamFeedbackReader
        const key = yield* newKey
        const other = yield* newKey
        const answers = { ...unansweredExamFeedback, declaredResult: Option.some(passed) }
        const progress = { nextStep: 'difficulty' as const, completedAt: Option.none() }

        const feedbackOf = ({ userId, pathId }: typeof key) =>
          examFeedbackReader.find(userId, pathId, examSessionId)

        yield* examFeedbackRepository.save(key, answers, progress)

        const dismissed = yield* examFeedbackRepository.dismiss(key, SubmissionFixtures.sentAt(1))

        yield* examFeedbackRepository.dismiss(
          { ...key, examPart: 'oral' },
          SubmissionFixtures.sentAt(2),
        )
        yield* examFeedbackRepository.dismiss(other, SubmissionFixtures.sentAt(3))

        expect(dismissed).toMatchObject({ isDismissed: true, isCompleted: false, answers })
        expect((yield* feedbackOf(key)).map(record => record.examPart).toSorted()).toEqual([
          'oral',
          'written',
        ])

        yield* examFeedbackRepository.forget(key.userId)

        expect(yield* feedbackOf(key)).toEqual([])
        expect(yield* feedbackOf(other)).toHaveLength(1)
      }),
    )
  })
})
