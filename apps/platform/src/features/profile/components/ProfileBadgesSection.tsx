import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import {
  Empty,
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
import { Link } from '@tanstack/react-router'
import { Award, BrickWall, ChevronRight, Trophy } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { BricksHelp } from '~platform/features/learningXp/components/BricksHelp'
import { EarnedBadges } from '~platform/features/learningXp/components/EarnedBadges'
import { apiHttpClient } from '~platform/lib/api-client'

export const ProfileBadgesSection = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/profil' }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Odznaki i cegiełki</SectionHeaderTitle>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <SuspenseQueryWrapper>
        <SuspenseQuery
          options={learningXpQueryOptions(apiHttpClient, user.id)}
          isDataEmpty={() => false}
        >
          {data => (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <BricksTotal total={data.total} />
                <RankingLink />
              </div>
              {data.badges.length === 0 ? <NoBadges /> : <EarnedBadges badges={data.badges} />}
            </div>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

type BricksTotalProps = { total: number }

const BricksTotal: React.FC<BricksTotalProps> = ({ total }) => (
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
      <ItemDescription className="tabular-nums">{total}</ItemDescription>
    </ItemContent>
    <ItemActions>
      <BricksHelp />
    </ItemActions>
  </Item>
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
