import type { PublicProfile } from '@inzpro/api-contracts/modules/profiles/responses'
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
import { BrickWall } from 'lucide-react'
import type React from 'react'
import { StreakIcon } from '~platform/components/StreakIcon'
import { formatDays } from '~platform/features/streak/utils'

type PublicProfileStatsProps = { profile: PublicProfile }

export const PublicProfileStats: React.FC<PublicProfileStatsProps> = ({ profile }) => (
  <StatList>
    <StatItem
      icon={<BrickWall />}
      label="Zebrane cegiełki"
    >
      {profile.totalXp}
    </StatItem>
    <StatItem
      icon={<StreakIcon />}
      label="Seria dni nauki"
    >
      {formatDays(profile.currentStreak)}
    </StatItem>
  </StatList>
)

export const PublicProfileStatsSkeleton = () => (
  <StatList>
    <StatItemSkeleton icon={<BrickWall className="animate-pulse" />} />
    <StatItemSkeleton icon={<StreakIcon className="animate-pulse" />} />
  </StatList>
)

type StatListProps = { children: React.ReactNode }

const StatList: React.FC<StatListProps> = ({ children }) => (
  <ItemGroup
    render={<ul />}
    aria-label="Statystyki"
    className="grid sm:grid-cols-2"
  >
    {children}
  </ItemGroup>
)

type StatItemProps = { icon: React.ReactElement; label: string; children: React.ReactNode }

const StatItem: React.FC<StatItemProps> = ({ icon, label, children }) => (
  <li>
    <Item variant="background-soft">
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          {icon}
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <ItemDescription className="text-xs">{label}</ItemDescription>
        <ItemTitle className="tabular-nums">{children}</ItemTitle>
      </ItemContent>
    </Item>
  </li>
)

type StatItemSkeletonProps = { icon: React.ReactElement }

const StatItemSkeleton: React.FC<StatItemSkeletonProps> = ({ icon }) => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          {icon}
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <TextSkeleton
          size="xs"
          className="w-24"
        />
        <TextSkeleton
          size="sm"
          leading="snug"
          className="w-12"
        />
      </ItemContent>
    </Item>
  </li>
)
