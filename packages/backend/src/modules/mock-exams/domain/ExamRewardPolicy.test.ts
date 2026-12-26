import { describe, expect, it } from '@effect/vitest'
import {
  MockExamAttemptId,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Option, Schema } from 'effect'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

import * as AnswerSheetFixtures from '../testing/AnswerSheetFixtures.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as ExamRewardPolicy from './ExamRewardPolicy.js'
import * as ExamScoringPolicy from './ExamScoringPolicy.js'
import type { AnswerSheet } from './ExamScoringPolicy.js'
import type { FinishedAttempt } from './MockExamAttempt.js'

const perfect = AnswerSheetFixtures.answerSheet(2, ['correct', 'correct'])
const failing = AnswerSheetFixtures.answerSheet(1, ['wrong'])

const rewardOf = (
  sheet: AnswerSheet,
  attempt: FinishedAttempt = AttemptFixtures.finished,
  passedFullExamsBefore = 0,
) =>
  ExamRewardPolicy.rewardOf({
    attempt,
    sheet,
    result: ExamScoringPolicy.score(attempt, sheet),
    passedFullExamsBefore,
  })

const retry = {
  ...AttemptFixtures.finished,
  retryOf: Option.some(MockExamAttemptId.make(AttemptFixtures.uuid(9))),
}

const ranOutOfTime: FinishedAttempt = {
  ...AttemptFixtures.finished,
  endReason: timeExpiredAttempt,
}

const oncePaused: FinishedAttempt = {
  ...AttemptFixtures.finished,
  closedPauses: [{ pausedAt: AttemptFixtures.minutesIn(1), endedAt: AttemptFixtures.minutesIn(2) }],
}

const Marks = Schema.Array(Schema.Literals(['correct', 'wrong', 'unanswered', 'withdrawn']))

describe('ExamRewardPolicy', () => {
  it.prop(
    'counts every scored answer once, and a retry nothing beyond its answers',
    [Marks, Marks, Schema.Boolean],
    ([first, second, isRetry]) => {
      const reward = rewardOf(
        AnswerSheetFixtures.answerSheet(1, first, second),
        isRetry ? retry : AttemptFixtures.finished,
      )

      const marks = [...first, ...second]
      const correct = marks.filter(mark => mark === 'correct').length
      const answered = correct + marks.filter(mark => mark === 'wrong').length

      expect(reward.answers).toHaveLength(answered)
      expect(reward.answers.filter(answer => answer.isAnsweredCorrectly)).toHaveLength(correct)
      expect(Option.isNone(reward.finishedExam)).toBe(isRetry)
      expect(isRetry && reward.achievements.length > 0).toBe(false)
    },
  )

  it('turns one whole exam into the same result and reward as always', () => {
    const sheet = AnswerSheetFixtures.answerSheet(
      3,
      ['correct', 'correct', 'wrong'],
      ['correct', 'unanswered'],
    )

    const reward = rewardOf(sheet)

    expect(ExamScoringPolicy.score(AttemptFixtures.finished, sheet)).toMatchObject({
      correct: 3,
      incorrect: 2,
      unanswered: 1,
      scored: 5,
      percent: 60,
      passed: Option.some(true),
    })
    expect(
      reward.answers.map(({ position, isAnsweredCorrectly }) => [position, isAnsweredCorrectly]),
    ).toEqual([
      [1, true],
      [2, true],
      [3, false],
      [4, true],
    ])
    expect(reward.finishedExam).toEqual(
      Option.some({ attemptId: AttemptFixtures.finished.id, passed: true }),
    )
    expect(reward.achievements).toEqual([LearningAchievement.PassedMockExamWithoutPause()])
  })

  it.each([
    { outcome: 'a failed exam', sheet: failing, passed: false },
    { outcome: 'a passed exam', sheet: perfect, passed: true },
  ])('reports $outcome as finished', ({ sheet, passed }) => {
    expect(rewardOf(sheet).finishedExam).toEqual(
      Option.some({ attemptId: AttemptFixtures.finished.id, passed }),
    )
  })

  it('reports only the answers of a retry', () => {
    expect(rewardOf(perfect, retry)).toMatchObject({
      finishedExam: Option.none(),
      achievements: [],
      answers: [{ isAnsweredCorrectly: true }, { isAnsweredCorrectly: true }],
    })
  })

  it.each([
    {
      exam: 'a perfect unpaused pass',
      sheet: perfect,
      attempt: AttemptFixtures.finished,
      before: 0,
      achievements: [
        LearningAchievement.PerfectMockExam(),
        LearningAchievement.PassedMockExamWithoutPause(),
      ],
    },
    {
      exam: 'the fifth pass, imperfect',
      sheet: AnswerSheetFixtures.answerSheet(1, ['correct', 'wrong']),
      attempt: AttemptFixtures.finished,
      before: 4,
      achievements: [
        LearningAchievement.PassedMockExamWithoutPause(),
        LearningAchievement.PassedFiveMockExams(),
      ],
    },
    {
      exam: 'a pass that ran out of time',
      sheet: perfect,
      attempt: ranOutOfTime,
      before: 0,
      achievements: [LearningAchievement.PerfectMockExam()],
    },
    {
      exam: 'a paused pass',
      sheet: perfect,
      attempt: oncePaused,
      before: 0,
      achievements: [LearningAchievement.PerfectMockExam()],
    },
    {
      exam: 'a failed exam',
      sheet: failing,
      attempt: AttemptFixtures.finished,
      before: 4,
      achievements: [],
    },
  ])('names the achievements of $exam', ({ sheet, attempt, before, achievements }) => {
    expect(rewardOf(sheet, attempt, before).achievements).toEqual(achievements)
  })
})
