import { getDocumentQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { documentRouteApi } from '../utils'
import { EditDocumentForm } from './EditDocumentForm'

export const DocumentSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = documentRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/sources' }} />
      <SuspenseQueryWrapper fallback={<DocumentSkeleton />}>
        <SuspenseQuery
          options={getDocumentQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {doc => (
            <>
              <SectionHeader>
                <SectionHeaderContent>
                  <SectionHeaderTitle
                    className="wrap-anywhere"
                    render={<h1 />}
                  >
                    {doc.title}
                  </SectionHeaderTitle>
                </SectionHeaderContent>
              </SectionHeader>
              <EditDocumentForm
                key={doc.id}
                document={doc}
              />
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

const DocumentSkeleton = () => (
  <>
    {' '}
    <Skeleton className="h-7 w-2/3" />
    <div className="flex w-full max-w-2xl flex-col gap-5">
      {['kind', 'code', 'abbreviation', 'title', 'description', 'eliIdentifier'].map(name => (
        <div
          key={name}
          className="flex flex-col gap-2"
        >
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-40" />
    </div>
  </>
)
