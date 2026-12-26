import { describe, expect, it } from '@effect/vitest'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Option, Schema } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'

import * as BadgePolicy from './BadgePolicy.js'
import { LearningAchievement } from './LearningActivity.js'

const attemptId = MockExamAttemptId.make('0190a000-0000-7000-8000-000000000001')

const nothing = { completedRounds: [], finishedExam: Option.none(), achievements: [] }

const badgesOf = (achievement: LearningAchievement) =>
  BadgePolicy.activityBadges({ ...nothing, achievements: [achievement] }, [])

const Total = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 20_000 }))

describe('BadgePolicy', () => {
  it.each([
    [6, []],
    [7, ['streak_7']],
    [14, ['streak_7', 'streak_14']],
    [200, ['streak_7', 'streak_14', 'streak_30', 'streak_60', 'streak_100', 'streak_200']],
  ])('a streak of %i days reaches %j', (length, badges) => {
    expect(BadgePolicy.activityBadges(nothing, [StreakLength.make(length)])).toEqual(badges)
  })

  it.each([
    [
      LearningAchievement.FinishedSession({ part: 'written', kind: 'study' }),
      'first_written_session',
    ],
    [LearningAchievement.FinishedSession({ part: 'oral', kind: 'study' }), 'first_oral_session'],
    [
      LearningAchievement.FinishedSession({ part: 'written', kind: 'review' }),
      'first_written_review_session',
    ],
    [
      LearningAchievement.FinishedSession({ part: 'oral', kind: 'review' }),
      'first_oral_review_session',
    ],
    [LearningAchievement.PerfectWrittenSession(), 'perfect_written_session'],
    [LearningAchievement.CompletedDailyPlan(), 'first_daily_plan'],
    [LearningAchievement.CompletedTopic(), 'first_completed_topic'],
    [LearningAchievement.CompletedOralQuiz(), 'first_completed_oral_quiz'],
    [LearningAchievement.PerfectOralQuiz(), 'perfect_oral_quiz'],
    [LearningAchievement.PerfectMockExam(), 'perfect_mock_exam'],
    [LearningAchievement.PassedMockExamWithoutPause(), 'unpaused_mock_exam_pass'],
    [LearningAchievement.PassedFiveMockExams(), 'five_passed_mock_exams'],
    [LearningAchievement.GaveExamFeedback({ part: 'written' }), 'written_exam_feedback'],
    [LearningAchievement.GaveExamFeedback({ part: 'oral' }), 'oral_exam_feedback'],
  ])('grants %o its badge', (achievement, badge) => {
    expect(badgesOf(achievement)).toEqual([badge])
  })

  it('grants nothing for ending a favourites session', () => {
    expect(
      badgesOf(LearningAchievement.FinishedSession({ part: 'written', kind: 'favourites' })),
    ).toEqual([])
  })

  it.each([
    [true, ['first_passed_mock_exam']],
    [false, []],
  ])('a finished exam, passed: %s, grants %j', (passed, badges) => {
    expect(
      BadgePolicy.activityBadges(
        { ...nothing, finishedExam: Option.some({ attemptId, passed }) },
        [],
      ),
    ).toEqual(badges)
  })

  it('lists the round, the exam or session, the streak and then the rest, each once', () => {
    const round = (part: 'written' | 'oral', number: number) => ({
      part,
      round: LearningRoundNumber.make(number),
    })

    expect(
      BadgePolicy.activityBadges(
        {
          completedRounds: [round('written', 1), round('written', 2), round('oral', 1)],
          finishedExam: Option.some({ attemptId, passed: true }),
          achievements: [
            LearningAchievement.CompletedDailyPlan(),
            LearningAchievement.FinishedSession({ part: 'oral', kind: 'study' }),
          ],
        },
        [StreakLength.make(7)],
      ),
    ).toEqual([
      'first_written_round',
      'first_oral_round',
      'first_passed_mock_exam',
      'first_oral_session',
      'streak_7',
      'first_daily_plan',
    ])
  })

  it.each([
    [499, []],
    [500, ['xp_500']],
    [2000, ['xp_500', 'xp_1000', 'xp_2000']],
    [10_000, ['xp_500', 'xp_1000', 'xp_2000', 'xp_5000', 'xp_10000']],
  ])('a total of %i XP reaches %j', (total, badges) => {
    expect(BadgePolicy.totalXpBadges(LearningXp.make(total))).toEqual(badges)
  })

  it.prop('never takes a total badge back as XP grows', [Total, Total], ([total, more]) => {
    expect(BadgePolicy.totalXpBadges(LearningXp.make(total + more))).toEqual(
      expect.arrayContaining([...BadgePolicy.totalXpBadges(LearningXp.make(total))]),
    )
  })
})
