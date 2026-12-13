import { listOralWorkItemsQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { useOralQuestionPage } from '../../hooks/useOralQuestionPage'
import { workItemsRequest } from '../../utils/requests'
import { oralQuestionRoute } from '../../utils/routes'
import { OralHistoryEmpty } from './OralHistoryEmpty'
import { OralWorkItemRow } from './OralWorkItemRow'

export const OralWorkItemsContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()
  const { page, changePage } = useOralQuestionPage('workItemsPage')

  return (
    <SuspenseQuery
      options={listOralWorkItemsQueryOptions(
        apiHttpClient,
        session.user.id,
        workItemsRequest(questionId, { workItemsPage: page }),
      )}
      isDataEmpty={({ meta }) => meta.total === 0}
      noDataFallback={<OralHistoryEmpty />}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(item => (
              <OralWorkItemRow
                key={item.id}
                item={item}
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

export const OralWorkItemsSkeleton = () => (
  <ul className="flex flex-col divide-y">
    {['first', 'second'].map(row => (
      <li
        key={row}
        className="flex flex-col gap-1 py-3 text-sm"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-5 w-56 max-w-full" />
          <Skeleton className="h-5 w-20 rounded-4xl" />
        </div>
        <Skeleton className="h-5 w-44" />
      </li>
    ))}
  </ul>
)
