import type { LearningXpResponse } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { Award, BrickWall, ChevronRight, CircleAlert, Trophy } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { BricksHelp } from '~platform/features/learningXp/components/BricksHelp'
import {
  EarnedBadgeItemSkeleton,
  EarnedBadgeList,
  EarnedBadges,
} from '~platform/features/learningXp/components/EarnedBadges'
import { apiHttpClient } from '~platform/lib/api-client'

export const ProfileBadgesSection = () => (
  <section className="app-layout-section gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/profil' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Odznaki i cegiełki</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <SuspenseQueryWrapper
          fallback={<BricksTotalSkeleton />}
          errorFallback={({ reset }) => <BricksTotalError reset={reset} />}
        >
          <BricksTotal />
        </SuspenseQueryWrapper>
        <RankingLink />
      </div>
      <SuspenseQueryWrapper
        fallback={<ProfileBadgesSkeleton />}
        errorFallback={({ reset }) => <ProfileBadgesError reset={reset} />}
      >
        <ProfileBadges />
      </SuspenseQueryWrapper>
    </div>
  </section>
)

const selectTotal = (learningXp: LearningXpResponse) => learningXp.total

const selectBadges = (learningXp: LearningXpResponse) => learningXp.badges

const BricksTotal = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{ ...learningXpQueryOptions(apiHttpClient, user.id), select: selectTotal }}
      isDataEmpty={() => false}
    >
      {total => (
        <BricksTotalItem>
          <ItemDescription className="tabular-nums">{total}</ItemDescription>
        </BricksTotalItem>
      )}
    </SuspenseQuery>
  )
}

const BricksTotalSkeleton = () => (
  <BricksTotalItem>
    <TextSkeleton
      size="sm"
      className="w-12"
    />
  </BricksTotalItem>
)

type BricksTotalErrorProps = { reset: () => void }

const BricksTotalError: React.FC<BricksTotalErrorProps> = ({ reset }) => (
  <BricksTotalItem>
    <ItemDescription role="alert">
      Nie udało się wczytać cegiełek.{' '}
      <Button
        variant="link"
        size="sm"
        className="h-auto p-0"
        onClick={reset}
      >
        Spróbuj ponownie
      </Button>
    </ItemDescription>
  </BricksTotalItem>
)

type BricksTotalItemProps = { children: React.ReactNode }

const BricksTotalItem: React.FC<BricksTotalItemProps> = ({ children }) => (
  <Item
    role="region"
    aria-label="Zebrane cegiełki"
    variant="background"
  >
    <ItemMedia>
      <IconWrapper
        variant="primary-soft"
        size="sm"
      >
        <BrickWall />
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-1">
      <ItemTitle>Zebrane cegiełki</ItemTitle>
      {children}
    </ItemContent>
    <ItemActions>
      <BricksHelp />
    </ItemActions>
  </Item>
)

const ProfileBadges = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{ ...learningXpQueryOptions(apiHttpClient, user.id), select: selectBadges }}
      isDataEmpty={badges => badges.length === 0}
      noDataFallback={<NoBadges />}
    >
      {badges => <EarnedBadges badges={badges} />}
    </SuspenseQuery>
  )
}

const ProfileBadgesSkeleton = () => (
  <EarnedBadgeList>
    <EarnedBadgeItemSkeleton />
    <EarnedBadgeItemSkeleton />
    <EarnedBadgeItemSkeleton />
  </EarnedBadgeList>
)

type ProfileBadgesErrorProps = { reset: () => void }

const ProfileBadgesError: React.FC<ProfileBadgesErrorProps> = ({ reset }) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie udało się wczytać odznak</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)

const RankingLink = () => (
  <Item
    variant="background-soft"
    render={<Link to="/ranking" />}
  >
    <ItemMedia>
      <IconWrapper
        variant="background"
        size="sm"
      >
        <Trophy />
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-1">
      <ItemTitle>Rywalizuj z innymi</ItemTitle>
      <ItemDescription>Zobacz swoją pozycję w rankingu.</ItemDescription>
    </ItemContent>
    <ItemActions>
      <ChevronRight
        aria-hidden="true"
        className="text-muted-foreground size-4 transition-transform group-hover/item:translate-x-0.5"
      />
    </ItemActions>
  </Item>
)

const NoBadges = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Award />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie masz jeszcze odznak</EmptyTitle>
      <EmptyDescription>
        Odznaki zdobywasz za ukończone sesje, rundy nauki, serie dni i zdane egzaminy próbne.
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
)
