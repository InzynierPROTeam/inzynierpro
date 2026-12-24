import { describe, expect, it } from '@effect/vitest'
import { unpausedMockExamPassBadge } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option } from 'effect'
import {
  AnswerFact,
  type GrantedRewards,
  LearningAchievement,
  LearningRewards,
  noRewards,
} from '~backend/modules/gamification/public.js'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { WrittenEvidence } from '~backend/modules/written-study/public.js'

import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { AttemptEvent } from '../domain/MockExamAttemptEvent.js'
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

const earned: GrantedRewards['badges'] = [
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
    Layer.mock(WrittenEvidence)({
      recordExamAnswers: batch => record(undefined, 'evidence', batch),
    }),
    Layer.mock(LearningRewards)({
      record: activity =>
        record(
          {
            earnedXp: LearningXp.make(23),
            rewards: { roundReward: Option.none(), badges: earned },
          },
          'reward',
          activity,
        ),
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
    MockExamAttemptDecider.AttemptCommand.Submit({ at: finishedAt }),
  ).pipe(Effect.flatMap(events => finishAttempt(attempt, events)))

  return { calls, settle: submit.pipe(Effect.provide(layer)) }
}

const evidenceOf = (question: typeof first, isCorrect: boolean) => ({
  questionId: question!.questionId,
  questionRevisionId: question!.questionRevisionId,
  answerId: Option.getOrThrow(question!.answer).answerId,
  isCorrect,
  position: question!.position,
  answeredAt,
})

const answerFactOf = (question: typeof first, isCorrect: boolean) =>
  AnswerFact.ExamAnswer({ questionId: question!.questionId, isCorrect, answeredAt })

const activityOf = {
  userId,
  pathId,
  examSessionId: LearnerPathFixtures.examSessionId,
  occurredAt: finishedAt,
  answers: [answerFactOf(second, false), answerFactOf(first, true)],
  completedRounds: [],
}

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
  it.effect('settles a passed exam: evidence, reward, result and statistics', () =>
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
            pathId,
            goalVersion: AttemptFixtures.attemptFields.goalVersion,
            attemptId,
            answers: [evidenceOf(second, false), evidenceOf(first, true)],
          },
        ],
        [
          'reward',
          {
            ...activityOf,
            finishedExam: Option.some({ attemptId, passed: true }),
            achievements: [LearningAchievement.PassedMockExamWithoutPause()],
          },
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

  it.effect('reports a retry without a finished exam and keeps it out of the statistics', () =>
    Effect.gen(function* () {
      const { calls, settle } = recording(Option.some(retrySource))

      yield* settle

      expect(calls.map(([name]) => name)).toEqual(['freeze', 'evidence', 'reward', 'finish'])
      expect(calls[2]).toEqual([
        'reward',
        { ...activityOf, finishedExam: Option.none(), achievements: [] },
      ])
    }),
  )

  it.effect.each([
    { change: 'no event', events: [] },
    {
      change: 'a pause',
      events: [AttemptEvent.AttemptPaused({ pausedAt: finishedAt })],
    },
  ])('grants nothing and settles nothing after $change', ({ events }) =>
    Effect.gen(function* () {
      const rewards = yield* finishAttempt(AttemptFixtures.inProgress, events).pipe(
        Effect.provide(
          Layer.mergeAll(
            LearnerPathFixtures.assignedPath(),
            Layer.mock(MockExamAttemptRepository)({}),
            Layer.mock(WrittenEvidence)({}),
            Layer.mock(LearningRewards)({}),
            Layer.mock(ExamStatisticsRepository)({}),
          ),
        ),
      )

      expect(rewards).toEqual(noRewards)
    }),
  )
})
