import { expect } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Effect } from 'effect'
import {
  examConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ExamFeedbackReader } from '../../application/ports/ExamFeedbackReader.js'
import { ExamFeedbackRepository } from '../../application/ports/ExamFeedbackRepository.js'
import * as SubmissionFixtures from '../../testing/SubmissionFixtures.js'

const examSessionId = ExamSessionId.make(examConfiguration.examSessionId)

integration('SqlExamFeedbackReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('finds the feedback of one learner, path and session', () =>
      Effect.gen(function* () {
        const examFeedbackRepository = yield* ExamFeedbackRepository
        const examFeedbackReader = yield* ExamFeedbackReader

        const [userId, otherUserId] = [
          yield* SubmissionFixtures.newAccount,
          yield* SubmissionFixtures.newAccount,
        ]

        const pathId = yield* pathOf(examConfiguration)
        const otherPathId = yield* pathOf(otherExamConfiguration)
        const otherSessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000002')
        const key = { userId, pathId, examSessionId, examPart: 'written' as const }

        yield* examFeedbackRepository.dismiss(key, SubmissionFixtures.sentAt(1))
        yield* examFeedbackRepository.dismiss(
          { ...key, userId: otherUserId },
          SubmissionFixtures.sentAt(1),
        )
        yield* examFeedbackRepository.dismiss(
          { ...key, pathId: otherPathId },
          SubmissionFixtures.sentAt(1),
        )
        yield* examFeedbackRepository.dismiss(
          { ...key, examSessionId: otherSessionId, examPart: 'oral' },
          SubmissionFixtures.sentAt(1),
        )

        expect(yield* examFeedbackReader.find(userId, pathId, examSessionId)).toEqual([
          expect.objectContaining({ examSessionId, examPart: 'written', isDismissed: true }),
        ])
      }),
    )
  })
})
