import { listOralStructureChangesQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { useOralQuestionPage } from '../../hooks/useOralQuestionPage'
import { structureChangesRequest } from '../../utils/requests'
import { oralQuestionRoute } from '../../utils/routes'
import { OralHistoryEmpty } from './OralHistoryEmpty'
import { OralStructureRow } from './OralStructureRow'

export const OralStructureContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()
  const { page, changePage } = useOralQuestionPage('structurePage')

  return (
    <SuspenseQuery
      options={listOralStructureChangesQueryOptions(
        apiHttpClient,
        session.user.id,
        structureChangesRequest(questionId, { structurePage: page }),
      )}
      isDataEmpty={({ meta }) => meta.total === 0}
      noDataFallback={<OralHistoryEmpty />}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(change => (
              <OralStructureRow
                key={change.id}
                change={change}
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

export const OralStructureSkeleton = () => (
  <ul className="flex flex-col divide-y">
    {['first', 'second'].map(row => (
      <li
        key={row}
        className="flex flex-col gap-1 py-3 text-sm"
      >
        <Skeleton className="h-5 w-80 max-w-full" />
        <Skeleton className="h-5 w-48 max-w-full" />
      </li>
    ))}
  </ul>
)
