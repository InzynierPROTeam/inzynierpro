import { describe, expect, it } from '@effect/vitest'
import {
  fivePassedMockExamsBadge,
  perfectMockExamBadge,
  unpausedMockExamPassBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import {
  MockExamAttemptId,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Option, Schema } from 'effect'

import * as AnswerSheetFixtures from '../testing/AnswerSheetFixtures.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as ExamRewardPolicy from './ExamRewardPolicy.js'
import * as ExamScoringPolicy from './ExamScoringPolicy.js'
import type { AnswerSheet } from './ExamScoringPolicy.js'
import type { FinishedAttempt } from './MockExamAttempt.js'

const passing = AnswerSheetFixtures.answerSheet(1, ['correct', 'wrong', 'unanswered', 'withdrawn'])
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
    'pays every scored answer once, and a retry nothing beyond its answers',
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
      expect(reward.answers.reduce((total, answer) => total + answer.xp, 0)).toBe(
        answered + correct,
      )
      expect(reward.studyDays.reduce((total, day) => total + day.answerCount, 0)).toBe(answered)
      expect(Option.isNone(reward.completion)).toBe(isRetry)
      expect(isRetry && (reward.passedFullExam || reward.badges.length > 0)).toBe(false)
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
    expect(reward.answers.map(({ position, xp }) => [position, xp])).toEqual([
      [1, 2],
      [2, 2],
      [3, 1],
      [4, 2],
    ])
    expect(reward.studyDays).toEqual([{ answeredAt: AttemptFixtures.minutesIn(1), answerCount: 4 }])
    expect(reward.completion).toEqual(Option.some({ amount: 20, dailyLimit: 3 }))
    expect(reward.badges).toEqual([unpausedMockExamPassBadge])
  })

  it('pays for each answer that counts, more for a correct one', () => {
    expect(rewardOf(passing).answers.map(answer => answer.xp)).toEqual([2, 1])
  })

  it.each([
    { outcome: 'a failed exam', sheet: failing, amount: 10, passedFullExam: false },
    { outcome: 'a passed exam', sheet: perfect, amount: 20, passedFullExam: true },
  ])('pays $amount XP for finishing $outcome', ({ sheet, amount, passedFullExam }) => {
    const reward = rewardOf(sheet)

    expect(reward.completion).toEqual(Option.some({ amount, dailyLimit: 3 }))
    expect(reward.passedFullExam).toBe(passedFullExam)
  })

  it('pays a retry for its answers only', () => {
    expect(rewardOf(perfect, retry)).toMatchObject({
      completion: Option.none(),
      passedFullExam: false,
      badges: [],
      answers: [{ xp: 2 }, { xp: 2 }],
    })
  })

  it.each([
    {
      exam: 'a perfect unpaused pass',
      sheet: perfect,
      attempt: AttemptFixtures.finished,
      before: 0,
      badges: [perfectMockExamBadge, unpausedMockExamPassBadge],
    },
    {
      exam: 'the fifth pass, imperfect',
      sheet: AnswerSheetFixtures.answerSheet(1, ['correct', 'wrong']),
      attempt: AttemptFixtures.finished,
      before: 4,
      badges: [unpausedMockExamPassBadge, fivePassedMockExamsBadge],
    },
    {
      exam: 'a pass that ran out of time',
      sheet: perfect,
      attempt: ranOutOfTime,
      before: 0,
      badges: [perfectMockExamBadge],
    },
    {
      exam: 'a paused pass',
      sheet: perfect,
      attempt: oncePaused,
      before: 0,
      badges: [perfectMockExamBadge],
    },
    {
      exam: 'a failed exam',
      sheet: failing,
      attempt: AttemptFixtures.finished,
      before: 4,
      badges: [],
    },
  ])('grants the badges of $exam', ({ sheet, attempt, before, badges }) => {
    expect(rewardOf(sheet, attempt, before).badges).toEqual(badges)
  })

  it('counts the streak by the study day each answer was given on', () => {
    const lateEvening = DateTime.makeUnsafe('2026-11-13T22:30:00.000Z')
    const afterMidnight = DateTime.makeUnsafe('2026-11-13T23:30:00.000Z')
    const sheet = AnswerSheetFixtures.answerSheet(1, ['correct', 'correct', 'wrong'])

    const spread = {
      ...sheet,
      questions: sheet.questions.map((question, index) => ({
        ...question,
        answer: Option.map(question.answer, answer => ({
          ...answer,
          answeredAt: index === 0 ? lateEvening : afterMidnight,
        })),
      })),
    }

    expect(rewardOf(spread).studyDays).toEqual([
      { answeredAt: lateEvening, answerCount: 1 },
      { answeredAt: afterMidnight, answerCount: 2 },
    ])
  })
})
