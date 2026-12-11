import type { UserId } from '@inzpro/domain/modules/identity/user'
import { learningXpKeys } from '@inzpro/queries/modules/learning-xp/keys'
import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { notificationKeys } from '@inzpro/queries/modules/notifications/keys'
import { toast } from '@inzpro/ui/components/toast'
import { getCurrentUtcIsoDateTime } from '@inzpro/utils/date'
import { useQueryClient } from '@tanstack/react-query'
import { apiHttpClient } from '~platform/lib/api-client'

import { useBadgeCelebration } from '../components/BadgeCelebrations'
import {
  celebratedBadge,
  type EarnedLearningXp,
  learningRewardToasts,
  withEarnedXp,
} from '../utils/rewards'

export const useCollectLearningRewards = (userId: UserId) => {
  const client = useQueryClient()
  const celebrate = useBadgeCelebration()

  return (earned: EarnedLearningXp, afterFeedback = false) => {
    const { queryKey } = learningXpQueryOptions(apiHttpClient, userId)

    if (celebrate !== null && celebratedBadge(earned.rewards) !== undefined) {
      celebrate({ rewards: earned.rewards, afterFeedback })
    } else {
      learningRewardToasts(earned.rewards).forEach(reward => toast(reward))
    }

    if (earned.rewards.badges.length > 0) {
      void client.invalidateQueries({ queryKey: notificationKeys.account(userId) })
    }

    if (client.isFetching({ queryKey }) > 0) {
      void client.invalidateQueries({ queryKey: learningXpKeys.account(userId) })

      return
    }

    client.setQueryData(queryKey, current =>
      current === undefined ? current : withEarnedXp(current, earned, getCurrentUtcIsoDateTime()),
    )
    void client.invalidateQueries({
      queryKey: learningXpKeys.account(userId),
      refetchType: 'none',
    })
  }
}
