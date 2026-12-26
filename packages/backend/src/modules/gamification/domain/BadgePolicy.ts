import {
  type BadgeCode,
  firstCompletedOralQuizBadge,
  firstCompletedTopicBadge,
  firstDailyPlanBadge,
  firstOralReviewSessionBadge,
  firstOralRoundBadge,
  firstOralSessionBadge,
  firstPassedMockExamBadge,
  firstWrittenReviewSessionBadge,
  firstWrittenRoundBadge,
  firstWrittenSessionBadge,
  fivePassedMockExamsBadge,
  oralExamFeedbackBadge,
  perfectMockExamBadge,
  perfectOralQuizBadge,
  perfectWrittenSessionBadge,
  streakBadgeThresholds,
  totalXpBadgeThresholds,
  unpausedMockExamPassBadge,
  writtenExamFeedbackBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  regularStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Array as Arr, Option, Record } from 'effect'

import { LearningAchievement, type LearningActivity } from './LearningActivity.js'

const achievementBadges = LearningAchievement.$match({
  FinishedSession: ({ part, kind }): ReadonlyArray<BadgeCode> => {
    if (kind === reviewStudySession) {
      return [
        part === writtenExamAccess ? firstWrittenReviewSessionBadge : firstOralReviewSessionBadge,
      ]
    }

    if (kind === regularStudySession) {
      return [part === writtenExamAccess ? firstWrittenSessionBadge : firstOralSessionBadge]
    }

    return []
  },
  PerfectWrittenSession: (): ReadonlyArray<BadgeCode> => [perfectWrittenSessionBadge],
  CompletedDailyPlan: (): ReadonlyArray<BadgeCode> => [firstDailyPlanBadge],
  CompletedTopic: (): ReadonlyArray<BadgeCode> => [firstCompletedTopicBadge],
  CompletedOralQuiz: (): ReadonlyArray<BadgeCode> => [firstCompletedOralQuizBadge],
  PerfectOralQuiz: (): ReadonlyArray<BadgeCode> => [perfectOralQuizBadge],
  PerfectMockExam: (): ReadonlyArray<BadgeCode> => [perfectMockExamBadge],
  PassedMockExamWithoutPause: (): ReadonlyArray<BadgeCode> => [unpausedMockExamPassBadge],
  PassedFiveMockExams: (): ReadonlyArray<BadgeCode> => [fivePassedMockExamsBadge],
  GaveExamFeedback: ({ part }): ReadonlyArray<BadgeCode> => [
    part === writtenExamAccess ? writtenExamFeedbackBadge : oralExamFeedbackBadge,
  ],
})

const reachedBadges = <Code extends BadgeCode>(
  thresholds: Readonly<Record<Code, number>>,
  reached: number,
): ReadonlyArray<BadgeCode> => Record.keys(thresholds).filter(code => reached >= thresholds[code])

export const activityBadges = (
  activity: Pick<LearningActivity, 'completedRounds' | 'finishedExam' | 'achievements'>,
  reachedStreaks: ReadonlyArray<StreakLength>,
): ReadonlyArray<BadgeCode> => {
  const isSession = LearningAchievement.$is('FinishedSession')

  const codes: ReadonlyArray<BadgeCode> = [
    ...activity.completedRounds.map(({ part }): BadgeCode =>
      part === writtenExamAccess ? firstWrittenRoundBadge : firstOralRoundBadge,
    ),
    ...Option.match(
      Option.filter(activity.finishedExam, ({ passed }) => passed),
      {
        onNone: (): ReadonlyArray<BadgeCode> => [],
        onSome: (): ReadonlyArray<BadgeCode> => [firstPassedMockExamBadge],
      },
    ),
    ...activity.achievements.filter(isSession).flatMap(achievementBadges),
    ...reachedStreaks.flatMap(length => reachedBadges(streakBadgeThresholds, length)),
    ...activity.achievements
      .filter(achievement => !isSession(achievement))
      .flatMap(achievementBadges),
  ]

  return Arr.dedupe(codes)
}

export const totalXpBadges = (total: LearningXp) => reachedBadges(totalXpBadgeThresholds, total)
