import type {
  PublicProfile,
  PublicProfilePath,
} from '@inzpro/api-contracts/modules/profiles/responses'
import { publicProfileQueryOptions } from '@inzpro/queries/modules/profiles/queries'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { Milestone } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { publicProfileRouteApi } from '../utils'

export const PublicProfilePathsSection = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { userId } = publicProfileRouteApi.useParams()

  return (
    <SuspenseQueryWrapper
      fallback={<PublicProfilePathsSectionSkeleton />}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={{
          ...publicProfileQueryOptions(apiHttpClient, user.id, { params: { userId } }),
          select: (profile: PublicProfile) => profile.paths,
        }}
        isDataEmpty={paths => paths.length === 0}
        noDataFallback={
          <PathsSection>
            <NoPaths />
          </PathsSection>
        }
      >
        {paths => (
          <PathsSection>
            <PathList>
              {paths.map(path => (
                <PathItem
                  key={`${path.specialization.id}-${path.qualificationKind.id}-${path.qualificationScope.id}`}
                  path={path}
                />
              ))}
            </PathList>
          </PathsSection>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type PathsSectionProps = { children: React.ReactNode }

const PathsSection: React.FC<PathsSectionProps> = ({ children }) => (
  <section
    aria-labelledby="public-profile-paths-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="public-profile-paths-title"
          render={<h2 />}
        >
          Ścieżki nauki
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    {children}
  </section>
)

type PathListProps = { children: React.ReactNode }

const PathList: React.FC<PathListProps> = ({ children }) => (
  <ItemGroup
    render={<ul />}
    aria-label="Aktywne ścieżki nauki"
  >
    {children}
  </ItemGroup>
)

type PathItemProps = { path: PublicProfilePath }

const PathItem: React.FC<PathItemProps> = ({ path }) => (
  <li>
    <Item variant="background-soft">
      <ItemContent>
        <ItemTitle className="line-clamp-none">{path.specialization.name}</ItemTitle>
        <ItemDescription className="line-clamp-none text-xs">
          {joinWithDivider([path.qualificationKind.name, path.qualificationScope.name])}
        </ItemDescription>
        <ItemDescription className="line-clamp-none text-xs">
          Cel: {path.examSession.name} ({formatDate(path.examSession.writtenAt)})
        </ItemDescription>
      </ItemContent>
    </Item>
  </li>
)

const PublicProfilePathsSectionSkeleton = () => (
  <PathsSection>
    <PathList>
      <PathItemSkeleton />
    </PathList>
  </PathsSection>
)

const PathItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemContent>
        <TextSkeleton
          size="sm"
          leading="snug"
          className="w-48"
        />
        <TextSkeleton
          size="xs"
          className="w-64 max-w-full"
        />
        <TextSkeleton
          size="xs"
          className="w-44"
        />
      </ItemContent>
    </Item>
  </li>
)

const NoPaths = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Milestone />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak aktywnych ścieżek</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
