import type { UserId } from '@inzpro/domain/modules/identity/user'
import { streakKeys } from '@inzpro/queries/modules/streak/keys'
import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { getCurrentDate } from '@inzpro/utils/date'
import { useQueryClient } from '@tanstack/react-query'
import { apiHttpClient } from '~platform/lib/api-client'

import { isStreakSettledToday } from '../utils'

export const useRefreshStreak = (userId: UserId) => {
  const client = useQueryClient()

  return async () => {
    const cached = client.getQueryState(streakQueryOptions(apiHttpClient, userId).queryKey)

    if (
      cached?.data !== undefined &&
      isStreakSettledToday(cached.data, cached.dataUpdatedAt, getCurrentDate())
    ) {
      return
    }

    await client.invalidateQueries({ queryKey: streakKeys.account(userId) })
  }
}
