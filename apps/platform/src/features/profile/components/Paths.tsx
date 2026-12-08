import type { GetPathsRes } from '@inzpro/api-client/modules/preparation'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { pathsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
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
import { ItemGroup } from '@inzpro/ui/components/item'
import { Link } from '@tanstack/react-router'
import { CircleAlert, Milestone, Plus } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { Path, PathSkeleton } from './Path'

export const Paths = () => (
  <div className="flex flex-col gap-6">
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => null}
    >
      <PathLimitNote />
    </SuspenseQueryWrapper>
    <ItemGroup aria-label="Twoje ścieżki">
      <SuspenseQueryWrapper
        fallback={<PathsSkeleton />}
        errorFallback={({ reset }) => <PathsError reset={reset} />}
      >
        <PathsContent />
      </SuspenseQueryWrapper>
    </ItemGroup>
  </div>
)

const selectPathLimit = (paths: GetPathsRes) =>
  paths.data.length >= maxUserQualificationPaths
    ? { hasArchivedPath: paths.data.some(path => path.archived) }
    : null

const PathLimitNote = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{
        ...pathsQueryOptions(apiHttpClient, user.id, {
          query: { limit: PageLimit.make(maxUserQualificationPaths) },
        }),
        select: selectPathLimit,
      }}
      isDataEmpty={(limit): limit is null => limit === null}
      noDataFallback={null}
    >
      {({ hasArchivedPath }) => (
        <p className="text-muted-foreground -mt-6 text-sm">
          Masz już maksymalną liczbę ścieżek ({maxUserQualificationPaths})
          {hasArchivedPath ? ', łącznie z archiwalnymi' : null}.
        </p>
      )}
    </SuspenseQuery>
  )
}

const PathsContent = () => {
  const {
    session: { user },
    selectedPathId,
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={pathsQueryOptions(apiHttpClient, user.id, {
        query: { limit: PageLimit.make(maxUserQualificationPaths) },
      })}
      isDataEmpty={paths => paths.data.length === 0}
      noDataFallback={<NoPaths />}
    >
      {paths =>
        paths.data.map(path => (
          <Path
            key={path.id}
            path={path}
            isSelected={!path.archived && path.id === selectedPathId}
          />
        ))
      }
    </SuspenseQuery>
  )
}

const PathsSkeleton = () => (
  <>
    <PathSkeleton />
    <PathSkeleton />
  </>
)

const NoPaths = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Milestone />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie masz jeszcze przypisanych ścieżek</EmptyTitle>
      <EmptyDescription>Dodaj ścieżkę, aby rozpocząć przygotowania.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent className="flex-row justify-center">
      <Button
        variant="border-primary"
        nativeButton={false}
        render={<Link to="/pierwsze-kroki" />}
      >
        <Plus />
        Dodaj ścieżkę
      </Button>
    </EmptyContent>
  </Empty>
)

type PathsErrorProps = { reset: () => void }

const PathsError: React.FC<PathsErrorProps> = ({ reset }) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie udało się wczytać ścieżek</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)
