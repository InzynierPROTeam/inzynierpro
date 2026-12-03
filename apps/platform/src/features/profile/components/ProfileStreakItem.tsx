import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { useQuery } from '@tanstack/react-query'
import { Flame } from 'lucide-react'
import { StreakShareButton } from '~platform/features/sharePoster/components/StreakShareButton'
import { formatDays } from '~platform/features/streak/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { profileRouteApi } from '../utils'

export const ProfileStreakItem = () => {
  const {
    session: { user },
  } = profileRouteApi.useRouteContext()

  const { data: streak } = useQuery(streakQueryOptions(apiHttpClient, user.id))

  if (streak === undefined) {
    return null
  }

  return (
    <Item
      variant="background-soft"
      role="listitem"
    >
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          <Flame />
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <ItemDescription className="text-xs">Seria dni nauki</ItemDescription>
        <ItemTitle>{formatDays(streak.currentStreak)}</ItemTitle>
      </ItemContent>
      <ItemActions>
        <StreakShareButton streak={streak.currentStreak} />
      </ItemActions>
    </Item>
  )
}
