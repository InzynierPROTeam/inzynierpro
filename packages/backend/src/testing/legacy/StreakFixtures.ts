import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type DateTime, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { AnswerFact, LearningRewards } from '~backend/modules/gamification/public.js'
import { technicalPathA } from '~backend/testing/legacy/Preparation.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

export const qualifyFixtureDay = (userId: UserId, at: DateTime.Utc) =>
  runFixture(
    Effect.gen(function* () {
      const transaction = yield* Transaction
      const learningRewards = yield* LearningRewards

      yield* transaction.run(
        learningRewards.record({
          userId,
          pathId: QualificationPathId.make(technicalPathA),
          examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
          occurredAt: at,
          answers: Array.from({ length: 5 }, () =>
            AnswerFact.Written({
              questionId: WrittenQuestionId.make(SecureRandom.uuidV7Unsafe()),
              isCorrect: false,
              assistance: 'none',
              isDueReview: false,
              answeredAt: at,
            }),
          ),
          completedRounds: [],
          finishedExam: Option.none(),
          achievements: [],
        }),
      )
    }),
  )
