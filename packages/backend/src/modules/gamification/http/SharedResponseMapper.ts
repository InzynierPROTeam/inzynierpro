import type { LearningRewards as LearningRewardsResponse } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { Option } from 'effect'

import type { GrantedRewards } from '../domain/Reward.js'

export const toResponse = (rewards: GrantedRewards): LearningRewardsResponse => ({
  roundReward: Option.getOrNull(rewards.roundReward),
  badges: rewards.badges,
})
