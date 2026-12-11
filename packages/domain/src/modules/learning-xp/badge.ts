import { Schema } from 'effect'

import { LearningXp } from './learning-xp.js'

export const firstWrittenSessionBadge = 'first_written_session'
export const firstOralSessionBadge = 'first_oral_session'
export const firstWrittenReviewSessionBadge = 'first_written_review_session'
export const firstOralReviewSessionBadge = 'first_oral_review_session'
export const streak7Badge = 'streak_7'
export const streak14Badge = 'streak_14'
export const streak30Badge = 'streak_30'
export const streak60Badge = 'streak_60'
export const streak100Badge = 'streak_100'
export const streak200Badge = 'streak_200'
export const firstWrittenRoundBadge = 'first_written_round'
export const firstOralRoundBadge = 'first_oral_round'
export const firstPassedMockExamBadge = 'first_passed_mock_exam'
export const xp500Badge = 'xp_500'
export const xp1000Badge = 'xp_1000'
export const xp2000Badge = 'xp_2000'
export const xp5000Badge = 'xp_5000'
export const xp10000Badge = 'xp_10000'

export const firstDailyPlanBadge = 'first_daily_plan'
export const fivePassedMockExamsBadge = 'five_passed_mock_exams'
export const firstCompletedOralQuizBadge = 'first_completed_oral_quiz'
export const perfectOralQuizBadge = 'perfect_oral_quiz'
export const writtenExamFeedbackBadge = 'written_exam_feedback'
export const oralExamFeedbackBadge = 'oral_exam_feedback'
export const firstCompletedTopicBadge = 'first_completed_topic'
export const unpausedMockExamPassBadge = 'unpaused_mock_exam_pass'
export const perfectMockExamBadge = 'perfect_mock_exam'
export const perfectWrittenSessionBadge = 'perfect_written_session'

export const streakBadgeThresholds = {
  [streak7Badge]: 7,
  [streak14Badge]: 14,
  [streak30Badge]: 30,
  [streak60Badge]: 60,
  [streak100Badge]: 100,
  [streak200Badge]: 200,
} as const

export const totalXpBadgeThresholds = {
  [xp500Badge]: 500,
  [xp1000Badge]: 1000,
  [xp2000Badge]: 2000,
  [xp5000Badge]: 5000,
  [xp10000Badge]: 10_000,
} as const

export const badgeCodeValues = [
  firstWrittenSessionBadge,
  firstOralSessionBadge,
  firstWrittenReviewSessionBadge,
  firstOralReviewSessionBadge,
  streak7Badge,
  streak14Badge,
  streak30Badge,
  streak60Badge,
  streak100Badge,
  streak200Badge,
  firstWrittenRoundBadge,
  firstOralRoundBadge,
  firstPassedMockExamBadge,
  xp500Badge,
  xp1000Badge,
  xp2000Badge,
  xp5000Badge,
  xp10000Badge,
  firstDailyPlanBadge,
  fivePassedMockExamsBadge,
  firstCompletedOralQuizBadge,
  perfectOralQuizBadge,
  writtenExamFeedbackBadge,
  oralExamFeedbackBadge,
  firstCompletedTopicBadge,
  unpausedMockExamPassBadge,
  perfectMockExamBadge,
  perfectWrittenSessionBadge,
] as const

export const BadgeCode = Schema.Literals(badgeCodeValues)

export type BadgeCode = typeof BadgeCode.Type

export const badgeRewards = {
  [firstWrittenSessionBadge]: LearningXp.make(25),
  [firstOralSessionBadge]: LearningXp.make(25),
  [firstWrittenReviewSessionBadge]: LearningXp.make(25),
  [firstOralReviewSessionBadge]: LearningXp.make(25),
  [streak7Badge]: LearningXp.make(50),
  [streak14Badge]: LearningXp.make(100),
  [streak30Badge]: LearningXp.make(150),
  [streak60Badge]: LearningXp.make(200),
  [streak100Badge]: LearningXp.make(300),
  [streak200Badge]: LearningXp.make(500),
  [firstWrittenRoundBadge]: LearningXp.make(500),
  [firstOralRoundBadge]: LearningXp.make(500),
  [firstPassedMockExamBadge]: LearningXp.make(250),
  [xp500Badge]: LearningXp.make(25),
  [xp1000Badge]: LearningXp.make(50),
  [xp2000Badge]: LearningXp.make(75),
  [xp5000Badge]: LearningXp.make(100),
  [xp10000Badge]: LearningXp.make(150),
  [firstDailyPlanBadge]: LearningXp.make(25),
  [fivePassedMockExamsBadge]: LearningXp.make(250),
  [firstCompletedOralQuizBadge]: LearningXp.make(25),
  [perfectOralQuizBadge]: LearningXp.make(100),
  [writtenExamFeedbackBadge]: LearningXp.make(50),
  [oralExamFeedbackBadge]: LearningXp.make(50),
  [firstCompletedTopicBadge]: LearningXp.make(50),
  [unpausedMockExamPassBadge]: LearningXp.make(150),
  [perfectMockExamBadge]: LearningXp.make(500),
  [perfectWrittenSessionBadge]: LearningXp.make(150),
} satisfies Record<BadgeCode, LearningXp>
