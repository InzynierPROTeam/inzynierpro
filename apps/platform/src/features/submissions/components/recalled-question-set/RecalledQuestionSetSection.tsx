import { PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { pathsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardContent } from '@inzpro/ui/components/card'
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
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link, useNavigate } from '@tanstack/react-router'
import { Milestone, Plus } from 'lucide-react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { resolveSelectedPath } from '~platform/features/examPaths/stores'
import { apiHttpClient } from '~platform/lib/api-client'

import { RecalledQuestionSetForm } from './RecalledQuestionSetForm'

export const RecalledQuestionSetSection = () => {
  const {
    selectedPathId,
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const navigate = useNavigate()

  return (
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
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96" />}>
        <SuspenseQuery
          options={pathsQueryOptions(apiHttpClient, user.id, {
            query: { limit: PageLimit.make(maxUserQualificationPaths) },
          })}
          isDataEmpty={data => data.data.every(path => path.archived)}
          noDataFallback={<NoActivePath />}
        >
          {data => {
            const activePaths = data.data.filter(path => !path.archived)
            const initialPath = resolveSelectedPath(activePaths, selectedPathId)

            return (
              initialPath !== undefined && (
                <Card>
                  <CardContent>
                    <RecalledQuestionSetForm
                      paths={activePaths}
                      initialPath={initialPath}
                      onDone={() => void navigate({ to: '/profil/zgloszenia' })}
                    />
                  </CardContent>
                </Card>
              )
            )
          }}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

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
