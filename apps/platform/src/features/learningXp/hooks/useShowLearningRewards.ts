import type { LearningRewards } from '@inzpro/api-contracts/modules/learning-xp/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { notificationKeys } from '@inzpro/queries/modules/notifications/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useQueryClient } from '@tanstack/react-query'

import { learningRewardToasts } from '../utils/rewards'

export const useShowLearningRewards = (userId: UserId) => {
  const client = useQueryClient()

  return (rewards: LearningRewards) => {
    learningRewardToasts(rewards).forEach(reward => toast.add(reward))

    if (rewards.badges.length > 0) {
      void client.invalidateQueries({ queryKey: notificationKeys.account(userId) })
    }
  }
}
