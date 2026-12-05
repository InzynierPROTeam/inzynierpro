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
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Award } from 'lucide-react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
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
            <SectionHeaderTitle render={<h1 />}>Twoje odznaki</SectionHeaderTitle>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <SuspenseQueryWrapper>
        <SuspenseQuery
          options={learningXpQueryOptions(apiHttpClient, user.id)}
          noDataFallback={<NoBadges />}
          isDataEmpty={data => data.badges.length === 0}
        >
          {data => <EarnedBadges badges={data.badges} />}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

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
