import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { Effect, Layer, Option } from 'effect'
import { UserLockService } from '~backend/modules/identity/public.js'
import { LearningRewardsService, noLearningRewards } from '~backend/modules/learning-xp/public.js'
import { StreakActivityService } from '~backend/modules/streak/public.js'
import { WrittenEvidence } from '~backend/modules/written-study/public.js'
import type { Journal } from '~backend/testing/Journal.js'

import { ExamStatisticsRepository } from '../application/ports/ExamStatisticsRepository.js'
import { MockExamAttemptReader } from '../application/ports/MockExamAttemptReader.js'
import { MockExamAttemptRepository } from '../application/ports/MockExamAttemptRepository.js'
import type { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as AnswerSheetFixtures from './AnswerSheetFixtures.js'
import * as AttemptFixtures from './AttemptFixtures.js'
import * as LearnerPathFixtures from './LearnerPathFixtures.js'

export const userLocks = (journal: Journal) =>
  Layer.mock(UserLockService)({ lockUser: () => journal.note('lock user') })

export const settlementOperations = (
  journal: Journal,
): Pick<
  MockExamAttemptRepository['Service'],
  'countPassedFullExams' | 'freezeAnswerSheet' | 'finish'
> => ({
  countPassedFullExams: () => Effect.succeed(0),
  freezeAnswerSheet: () => Effect.succeed(AnswerSheetFixtures.answerSheet(1, ['correct'])),
  finish: attempt => journal.note(`finish ${attempt.endReason}`),
})

export const settlementServices = (journal: Journal) =>
  Layer.mergeAll(
    LearnerPathFixtures.lockableAccess(journal),
    userLocks(journal),
    Layer.mock(WrittenEvidence)({ recordExamAnswers: () => Effect.void }),
    Layer.mock(LearningRewardsService)({
      awardXpBatch: () => Effect.succeed(LearningXp.make(0)),
      awardXp: () => Effect.succeed(LearningXp.make(0)),
      grantLearningRewards: () => Effect.succeed(noLearningRewards),
    }),
    Layer.mock(StreakActivityService)({
      grantStreakBridges: () => Effect.void,
      recordStreakAnswers: () => Effect.succeedNone,
    }),
    Layer.mock(ExamStatisticsRepository)({ recordFinishedExam: () => Effect.void }),
  )

export const writtenView = (journal: Journal, attempt: Option.Option<MockExamAttempt>) =>
  Layer.mock(MockExamAttemptReader)({
    details: () =>
      journal.note('read view').pipe(Effect.as(Option.map(attempt, AttemptFixtures.detailsOf))),
    retryQuestionCount: () => Effect.succeed(QuestionCount.make(0)),
  })

export const storedAttempt = (journal: Journal, attempt: Option.Option<MockExamAttempt>) =>
  Layer.mergeAll(
    Layer.mock(MockExamAttemptRepository)({
      lock: () => journal.note('lock attempt').pipe(Effect.as(attempt)),
      save: (_, event) => journal.note(event._tag),
      ...settlementOperations(journal),
    }),
    writtenView(journal, attempt),
  )

export const attemptRuntime = (journal: Journal, attempt: MockExamAttempt) =>
  Layer.mergeAll(
    journal.transaction,
    settlementServices(journal),
    storedAttempt(journal, Option.some(attempt)),
  )
