import type { GetPathsRes } from '@inzpro/api-client/modules/preparation'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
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
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link, useNavigate } from '@tanstack/react-router'
import { CircleAlert, Milestone, Plus } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { resolveSelectedPath } from '~platform/features/examPaths/stores'
import { apiHttpClient } from '~platform/lib/api-client'

import { recalledQuestionSetRouteApi } from '../../utils'
import { RecalledQuestionSetForm, RecalledQuestionSetFormSkeleton } from './RecalledQuestionSetForm'

export const RecalledQuestionSetSection = () => (
  <section className="app-layout-section gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/profil' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Pytania z Twojego egzaminu</SectionHeaderTitle>
          <SectionHeaderDescription>
            Zapisz pytania, które pamiętasz. Dane egzaminu uzupełniliśmy z Twojej ścieżki i celu.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <SuspenseQueryWrapper
      fallback={<RecalledQuestionSetFormSkeleton />}
      errorFallback={({ reset }) => <RecalledQuestionSetError reset={reset} />}
    >
      <RecalledQuestionSetContent />
    </SuspenseQueryWrapper>
  </section>
)

const selectRecalledPaths =
  (selectedPathId: QualificationPathId | undefined) => (paths: GetPathsRes) => {
    const activePaths = paths.data.filter(path => !path.archived)
    const initialPath = resolveSelectedPath(activePaths, selectedPathId)

    return initialPath === undefined ? null : { paths: activePaths, initialPath }
  }

const RecalledQuestionSetContent = () => {
  const {
    selectedPathId,
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { egzamin } = recalledQuestionSetRouteApi.useSearch()
  const navigate = useNavigate()

  return (
    <SuspenseQuery
      options={{
        ...pathsQueryOptions(apiHttpClient, user.id, {
          query: { limit: PageLimit.make(maxUserQualificationPaths) },
        }),
        select: selectRecalledPaths(selectedPathId),
      }}
      isDataEmpty={(selection): selection is null => selection === null}
      noDataFallback={<NoActivePath />}
    >
      {({ paths, initialPath }) => (
        <RecalledQuestionSetForm
          paths={paths}
          initialPath={initialPath}
          initialExamPart={egzamin}
          onDone={() => void navigate({ to: '/profil/zgloszenia' })}
        />
      )}
    </SuspenseQuery>
  )
}

type RecalledQuestionSetErrorProps = { reset: () => void }

const RecalledQuestionSetError: React.FC<RecalledQuestionSetErrorProps> = ({ reset }) => (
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

const NoActivePath = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Milestone />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie masz aktywnej ścieżki</EmptyTitle>
      <EmptyDescription>Dodaj ścieżkę, aby zgłosić pytania ze swojego egzaminu.</EmptyDescription>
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
