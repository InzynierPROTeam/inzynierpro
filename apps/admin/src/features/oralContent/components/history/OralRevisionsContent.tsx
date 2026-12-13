import { listOralRevisionsQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { useOralQuestionPage } from '../../hooks/useOralQuestionPage'
import { revisionsRequest } from '../../utils/requests'
import { oralQuestionRoute } from '../../utils/routes'
import { OralHistoryEmpty } from './OralHistoryEmpty'
import { OralRevisionRow } from './OralRevisionRow'

export const OralRevisionsContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()
  const { page, changePage } = useOralQuestionPage('revisionsPage')

  return (
    <SuspenseQuery
      options={listOralRevisionsQueryOptions(
        apiHttpClient,
        session.user.id,
        revisionsRequest(questionId, { revisionsPage: page }),
      )}
      isDataEmpty={({ meta }) => meta.total === 0}
      noDataFallback={<OralHistoryEmpty />}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(revision => (
              <OralRevisionRow
                key={revision.revisionId}
                revision={revision}
              />
            ))}
          </ul>
          <PageControls
            meta={meta}
            onPageChange={changePage}
          />
        </>
      )}
    </SuspenseQuery>
  )
}

export const OralRevisionsSkeleton = () => (
  <ul className="flex flex-col divide-y">
    {['first', 'second'].map(row => (
      <li
        key={row}
        className="flex flex-wrap items-center justify-between gap-2 py-3"
      >
        <Skeleton className="h-5 w-64 max-w-full" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-40 rounded-4xl" />
          <Skeleton className="h-8 w-40 rounded-4xl" />
        </div>
      </li>
    ))}
  </ul>
)
