import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { expect, test } from 'vitest'
import { LearningRoundNumber } from '~api/modules/learning/domain/learning-round.model.js'

import { LearningAchievement } from './learning-reward.model.js'
import { achievementBadges, totalXpBadges } from './learning-reward.rules.js'

test.each([
  { length: 6, expected: [] },
  { length: 7, expected: ['streak_7'] },
  { length: 13, expected: ['streak_7'] },
  { length: 14, expected: ['streak_7', 'streak_14'] },
  { length: 30, expected: ['streak_7', 'streak_14', 'streak_30'] },
  { length: 60, expected: ['streak_7', 'streak_14', 'streak_30', 'streak_60'] },
  { length: 100, expected: ['streak_7', 'streak_14', 'streak_30', 'streak_60', 'streak_100'] },
  {
    length: 200,
    expected: ['streak_7', 'streak_14', 'streak_30', 'streak_60', 'streak_100', 'streak_200'],
  },
])('a streak of $length days reaches $expected', ({ length, expected }) => {
  expect(
    achievementBadges(LearningAchievement.StreakReached({ length: StreakLength.make(length) })),
  ).toEqual(expected)
})

test.each([
  { part: 'written', expected: ['first_written_round'] },
  { part: 'oral', expected: ['first_oral_round'] },
] as const)('a completed $part round earns $expected', ({ part, expected }) => {
  expect(
    achievementBadges(
      LearningAchievement.CompletedRound({ part, round: LearningRoundNumber.make(2) }),
    ),
  ).toEqual(expected)
})

test.each([
  { part: 'written', kind: 'study', expected: ['first_written_session'] },
  { part: 'oral', kind: 'study', expected: ['first_oral_session'] },
  { part: 'written', kind: 'review', expected: ['first_written_review_session'] },
  { part: 'oral', kind: 'review', expected: ['first_oral_review_session'] },
  { part: 'written', kind: 'favourites', expected: [] },
] as const)('ending a $part $kind session earns $expected', ({ part, kind, expected }) => {
  expect(achievementBadges(LearningAchievement.FinishedSession({ part, kind }))).toEqual(expected)
})

test('passing a mock exam earns its first-time badge', () => {
  expect(achievementBadges(LearningAchievement.PassedMockExam())).toEqual([
    'first_passed_mock_exam',
  ])
})

test.each([
  { total: 499, expected: [] },
  { total: 500, expected: ['xp_500'] },
  { total: 1000, expected: ['xp_500', 'xp_1000'] },
  { total: 2000, expected: ['xp_500', 'xp_1000', 'xp_2000'] },
  { total: 5000, expected: ['xp_500', 'xp_1000', 'xp_2000', 'xp_5000'] },
  { total: 10_000, expected: ['xp_500', 'xp_1000', 'xp_2000', 'xp_5000', 'xp_10000'] },
])('a total of $total XP reaches $expected', ({ total, expected }) => {
  expect(totalXpBadges(LearningXp.make(total))).toEqual(expected)
})
