export { AccountProgress } from './application/AccountProgress.js'

export { GamificationAccountData } from './application/GamificationAccountData.js'

export { LearningRewards } from './application/LearningRewards.js'

export { execute as rebuildPeriodXp } from './application/RebuildPeriodXpCommand.js'

export {
  AnswerFact,
  type CompletedRound,
  type FinishedFullExam,
  LearningAchievement,
  type LearningActivity,
} from './domain/LearningActivity.js'

export {
  type ActivityReward,
  EarnedBadge,
  type GrantedBadge,
  type GrantedRewards,
  noRewards,
} from './domain/Reward.js'

export { totalXpBadges } from './domain/BadgePolicy.js'

export { qualifiesStudyDay, streakRecordOf } from './domain/StreakPolicy.js'

export type { BadgeXpAward, XpAward } from './domain/XpAward.js'

export { badgeAward } from './domain/XpAwardPolicy.js'

export { xpPeriodsOf } from './domain/XpPeriodPolicy.js'
