import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import type { UserProfile } from '~backend/modules/identity/public.js'
import type { EarnedBadge } from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import type { UserQualificationPath } from '~backend/modules/preparation/domain/PreparationModel.js'

export type PublicProfile = {
  readonly profile: UserProfile
  readonly totalXp: LearningXp
  readonly badges: ReadonlyArray<EarnedBadge>
  readonly currentStreak: StreakLength
  readonly paths: ReadonlyArray<UserQualificationPath>
}
