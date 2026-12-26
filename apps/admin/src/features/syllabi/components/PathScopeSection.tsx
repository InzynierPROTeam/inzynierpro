import { SyllabusNotFound } from '@inzpro/api-contracts/modules/syllabi/errors'
import {
  getScopedPathQueryOptions,
  getSyllabusOptionsQueryOptions,
} from '@inzpro/queries/modules/admin-syllabi/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { pathScopeRouteApi } from '../utils'
import { PathDocumentOrder } from './PathDocumentOrder'
import { PathSelect } from './PathSelect'
import { PathVersions } from './PathVersions'

export const PathScopeSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { path: pathId } = pathScopeRouteApi.useSearch()
  const navigate = useNavigate()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/syllabi' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['syllabi.pathOrder']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
        <SuspenseQuery
          options={getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id)}
          isDataEmpty={() => false}
        >
          {options => (
            <>
              <PathSelect
                options={options}
                pathId={pathId}
                onChange={path => void navigate({ to: '/syllabi/paths', search: { path } })}
              />
              {pathId !== undefined && (
                <SuspenseQueryWrapper
                  key={pathId}
                  fallback={<Skeleton className="h-96 w-full" />}
                  errorFallback={props =>
                    Schema.is(SyllabusNotFound)(props.error) ? (
                      <p className="text-muted-foreground text-sm">{m['syllabi.noPathList']()}</p>
                    ) : (
                      <DefaultErrorFallback {...props} />
                    )
                  }
                >
                  <SuspenseQuery
                    options={getScopedPathQueryOptions(apiHttpClient, session.user.id, {
                      params: { pathId },
                    })}
                    isDataEmpty={() => false}
                  >
                    {scoped => (
                      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2">
                        <PathDocumentOrder
                          pathId={pathId}
                          documents={scoped.documents}
                        />
                        <PathVersions
                          versions={scoped.versions}
                          documents={scoped.documents}
                          sessions={options.sessions}
                        />
                      </div>
                    )}
                  </SuspenseQuery>
                </SuspenseQueryWrapper>
              )}
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
