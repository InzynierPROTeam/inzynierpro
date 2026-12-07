import type { EarnedBadge } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { Award } from 'lucide-react'
import type React from 'react'

import { badgeNames } from '../config/badges'

type Badge = Pick<EarnedBadge, 'code'> & Partial<Pick<EarnedBadge, 'earnedAt'>>

type EarnedBadgesProps = { readonly badges: ReadonlyArray<Badge> }

export const EarnedBadges: React.FC<EarnedBadgesProps> = ({ badges }) => (
  <EarnedBadgeList>
    {badges.map(badge => (
      <EarnedBadgeItem
        key={badge.code}
        badge={badge}
      />
    ))}
  </EarnedBadgeList>
)

type EarnedBadgeListProps = { children: React.ReactNode }

export const EarnedBadgeList: React.FC<EarnedBadgeListProps> = ({ children }) => (
  <ItemGroup
    render={<ul />}
    aria-label="Zdobyte odznaki"
  >
    {children}
  </ItemGroup>
)

type EarnedBadgeItemProps = { badge: Badge }

const EarnedBadgeItem: React.FC<EarnedBadgeItemProps> = ({ badge }) => (
  <li>
    <Item variant="background-soft">
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          <Award />
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <ItemTitle>{badgeNames[badge.code]}</ItemTitle>
        {badge.earnedAt && (
          <ItemDescription className="text-xs">
            Zdobyta {formatDate(badge.earnedAt)}
          </ItemDescription>
        )}
      </ItemContent>
    </Item>
  </li>
)

export const EarnedBadgeItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          <Award className="animate-pulse" />
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <TextSkeleton
          size="sm"
          leading="snug"
          className="w-32"
        />
      </ItemContent>
    </Item>
  </li>
)
