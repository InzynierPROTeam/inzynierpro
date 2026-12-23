import { describe, expect, it } from '@effect/vitest'
import { unpausedMockExamPassBadge } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  examAnswerXpReason,
  finishedExamXpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { examMode } from '@inzpro/domain/modules/learning/review'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Effect, Layer, Option } from 'effect'
import {
  LearningAchievement,
  type LearningRewards,
  LearningRewardsService,
  noLearningRewards,
  reachedStreakAchievements,
} from '~backend/modules/learning-xp/public.js'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { passedMockExamBridgeOf, StreakActivityService } from '~backend/modules/streak/public.js'
import {
  noAssistance,
  writtenAnswerXpKey,
  WrittenEvidenceSource,
  WrittenReviewService,
} from '~backend/modules/written-study/public.js'

import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import * as AnswerSheetFixtures from '../testing/AnswerSheetFixtures.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { finishAttempt } from './AttemptFinalization.js'
import { ExamStatisticsRepository } from './ports/ExamStatisticsRepository.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const { userId, pathId, attemptId } = AttemptFixtures.attemptKey
const finishedAt = AttemptFixtures.minutesIn(4)
const answeredAt = AttemptFixtures.minutesIn(1)
const retrySource = MockExamAttemptId.make(AttemptFixtures.uuid(9))

const marked = AnswerSheetFixtures.answerSheet(1, ['correct', 'wrong', 'unanswered'])

const [right, wrong, skipped] = marked.questions

const sheet = {
  ...marked,
  questions: [
    { ...right!, questionRevisionId: wrong!.questionRevisionId },
    { ...wrong!, questionRevisionId: right!.questionRevisionId },
    skipped!,
  ],
}

const [first, second] = sheet.questions

const earned: LearningRewards['badges'] = [
  { code: unpausedMockExamPassBadge, xp: LearningXp.make(50) },
]

const recording = (retryOf: Option.Option<MockExamAttemptId>) => {
  const calls: Array<readonly [string, ...ReadonlyArray<unknown>]> = []

  const record = <A>(result: A, ...call: readonly [string, ...ReadonlyArray<unknown>]) =>
    Effect.sync(() => {
      calls.push(call)

      return result
    })

  const layer = Layer.mergeAll(
    LearnerPathFixtures.assignedPath(LearnerPathFixtures.learnerPath({ archived: true })),
    Layer.mock(MockExamAttemptRepository)({
      countPassedFullExams: () => Effect.succeed(0),
      freezeAnswerSheet: () => record(sheet, 'freeze'),
      finish: (_, outcome) => record(undefined, 'finish', outcome),
    }),
    Layer.mock(WrittenReviewService)({
      recordWrittenEvidence: (learner, evidence) =>
        record(undefined, 'evidence', learner, evidence),
    }),
    Layer.mock(LearningRewardsService)({
      awardXpBatch: (_, awards) => record(LearningXp.make(3), 'answer XP', awards),
      awardXp: (award, dailyLimit) => record(award.amount, 'completion XP', award, dailyLimit),
      grantLearningRewards: (_, achievements, badges) =>
        record({ roundReward: Option.none(), badges: earned }, 'rewards', achievements, badges),
    }),
    Layer.mock(StreakActivityService)({
      grantStreakBridges: (_, grant) => record(undefined, 'bridges', grant),
      recordStreakAnswers: (_, at, count) =>
        record(Option.some(StreakLength.make(7)), 'streak', at, count),
    }),
    Layer.mock(ExamStatisticsRepository)({
      recordFinishedExam: statistic => record(undefined, 'statistics', statistic),
    }),
  )

  const attempt = MockExamAttempt.cases.InProgress.make({
    ...AttemptFixtures.attemptFields,
    retryOf,
  })

  const submit = MockExamAttemptDecider.decide(
    attempt,
    MockExamAttemptDecider.AttemptCommand.cases.Submit.make({ at: finishedAt }),
  ).pipe(Effect.flatMap(events => finishAttempt(attempt, events)))

  return { calls, settle: submit.pipe(Effect.provide(layer)) }
}

const evidenceOf = (question: typeof first, isCorrect: boolean) => ({
  questionId: question!.questionId,
  questionRevisionId: question!.questionRevisionId,
  answerId: Option.getOrThrow(question!.answer).answerId,
  isCorrect,
  source: WrittenEvidenceSource.MockExamAnswer({ attemptId, position: question!.position }),
  mode: examMode,
  assistance: noAssistance,
  answeredAt,
})

const answerAwardOf = (question: typeof first, amount: number) => ({
  pathId,
  examSessionId: LearnerPathFixtures.examSessionId,
  reason: examAnswerXpReason,
  amount,
  awardKey: writtenAnswerXpKey(question!.questionId, answeredAt),
  awardedAt: answeredAt,
})

const score = {
  correct: 1,
  incorrect: 2,
  unanswered: 1,
  scored: 3,
  percent: 33,
  passed: Option.some(true),
  activeSeconds: 240,
  pauseCount: 0,
  pauseSeconds: 0,
  sections: [{ position: 1, name: 'Section 1', questionCount: 3, correct: 1 }],
}

describe('AttemptFinalization', () => {
  it.effect('settles a passed exam: evidence, XP, streak, badges, result and statistics', () =>
    Effect.gen(function* () {
      const { calls, settle } = recording(Option.none())

      const rewards = yield* settle

      expect(rewards).toEqual({ roundReward: Option.none(), badges: earned })
      expect(calls).toEqual([
        ['freeze'],
        [
          'evidence',
          {
            userId,
            qualificationPathId: pathId,
            goalVersion: AttemptFixtures.attemptFields.goalVersion,
          },
          [evidenceOf(second, false), evidenceOf(first, true)],
        ],
        ['answer XP', [answerAwardOf(second, 1), answerAwardOf(first, 2)]],
        [
          'completion XP',
          {
            userId,
            pathId,
            examSessionId: LearnerPathFixtures.examSessionId,
            reason: finishedExamXpReason,
            amount: 20,
            awardKey: `exam-finished:${attemptId}`,
            awardedAt: finishedAt,
          },
          3,
        ],
        ['bridges', passedMockExamBridgeOf(finishedAt)],
        ['streak', answeredAt, DailyAnswerCount.make(2)],
        [
          'rewards',
          [
            LearningAchievement.PassedMockExam(),
            ...reachedStreakAchievements(Option.some(StreakLength.make(7))),
          ],
          [unpausedMockExamPassBadge],
        ],
        ['finish', { result: score, earnedXp: 23, badges: earned }],
        [
          'statistics',
          {
            blueprintId: AttemptFixtures.attemptFields.blueprintId,
            blueprintVersion: AttemptFixtures.attemptFields.blueprintVersion,
            studyDay: studyDayOf(finishedAt).start,
            percent: 33,
            isPassed: true,
            activeSeconds: 240,
          },
        ],
      ])
    }),
  )

  it.effect('pays a retry for its answers only and keeps it out of the statistics', () =>
    Effect.gen(function* () {
      const { calls, settle } = recording(Option.some(retrySource))

      yield* settle

      expect(calls.map(([name]) => name)).toEqual([
        'freeze',
        'evidence',
        'answer XP',
        'streak',
        'rewards',
        'finish',
      ])
      expect(calls.at(-1)).toMatchObject(['finish', { earnedXp: 3 }])
    }),
  )

  it.effect.each([
    { change: 'no event', events: [] },
    {
      change: 'a pause',
      events: [
        MockExamAttemptDecider.AttemptEvent.cases.AttemptPaused.make({ pausedAt: finishedAt }),
      ],
    },
  ])('grants nothing and settles nothing after $change', ({ events }) =>
    Effect.gen(function* () {
      const rewards = yield* finishAttempt(AttemptFixtures.inProgress, events).pipe(
        Effect.provide(
          Layer.mergeAll(
            LearnerPathFixtures.assignedPath(),
            Layer.mock(MockExamAttemptRepository)({}),
            Layer.mock(WrittenReviewService)({}),
            Layer.mock(LearningRewardsService)({}),
            Layer.mock(StreakActivityService)({}),
            Layer.mock(ExamStatisticsRepository)({}),
          ),
        ),
      )

      expect(rewards).toEqual(noLearningRewards)
    }),
  )
})
