export { LearningRewardsService } from './application/AwardXpService.js'

export { XpDataService } from './application/LearnerDataService.js'

export { accountLearningXp } from './application/LearningXpQuery.js'

export {
  EarnedBadge,
  type GrantedBadge,
  LearningAchievement,
  type LearningRewards,
  noLearningRewards,
} from './domain/LearningRewardModel.js'

export { reachedStreakAchievements } from './domain/LearningRewardRules.js'

export {
  allTimeXpPeriod,
  DailyXpAwardLimit,
  type XpPeriod,
  xpPeriodKinds,
} from './domain/LearningXpModel.js'

export {
  examSessionXpPeriodOf,
  monthlyXpPeriodOf,
  previousMonthlyXpPeriodOf,
  previousWeeklyXpPeriodOf,
  weeklyXpPeriodOf,
  xpStudyDate,
} from './domain/LearningXpRules.js'
