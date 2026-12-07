import type { PublicProfile } from '@inzpro/api-contracts/modules/profiles/responses'
import { publicProfileQueryOptions } from '@inzpro/queries/modules/profiles/queries'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Award } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import {
  EarnedBadgeItemSkeleton,
  EarnedBadgeList,
  EarnedBadges,
} from '~platform/features/learningXp/components/EarnedBadges'
import { apiHttpClient } from '~platform/lib/api-client'

import { publicProfileRouteApi } from '../utils'

export const PublicProfileBadgesSection = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { userId } = publicProfileRouteApi.useParams()

  return (
    <SuspenseQueryWrapper
      fallback={<PublicProfileBadgesSectionSkeleton />}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={{
          ...publicProfileQueryOptions(apiHttpClient, user.id, { params: { userId } }),
          select: (profile: PublicProfile) => profile.badges,
        }}
        isDataEmpty={badges => badges.length === 0}
        noDataFallback={
          <BadgesSection>
            <NoBadges />
          </BadgesSection>
        }
      >
        {badges => (
          <BadgesSection>
            <EarnedBadges badges={badges} />
          </BadgesSection>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type BadgesSectionProps = { children: React.ReactNode }

const BadgesSection: React.FC<BadgesSectionProps> = ({ children }) => (
  <section
    aria-labelledby="public-profile-badges-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="public-profile-badges-title"
          render={<h2 />}
        >
          Odznaki
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    {children}
  </section>
)

const PublicProfileBadgesSectionSkeleton = () => (
  <BadgesSection>
    <EarnedBadgeList>
      <EarnedBadgeItemSkeleton />
      <EarnedBadgeItemSkeleton />
    </EarnedBadgeList>
  </BadgesSection>
)

const NoBadges = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Award />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak zdobytych odznak</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
