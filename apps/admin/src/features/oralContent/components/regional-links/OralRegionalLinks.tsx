import { listOralRegionalLinksQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useOralQuestionPage } from '../../hooks/useOralQuestionPage'
import { regionalLinksRequest } from '../../utils/requests'
import { oralQuestionRoute } from '../../utils/routes'
import { OralRegionalLinkRow } from './OralRegionalLinkRow'

export const OralRegionalLinks = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()
  const { page, changePage } = useOralQuestionPage('regionalPage')

  return (
    <SuspenseQuery
      options={listOralRegionalLinksQueryOptions(
        apiHttpClient,
        session.user.id,
        regionalLinksRequest(questionId, { regionalPage: page }),
      )}
      isDataEmpty={({ meta }) => meta.total === 0}
      noDataFallback={<OralRegionalLinksEmpty />}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(link => (
              <OralRegionalLinkRow
                key={link.id}
                link={link}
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

export const OralRegionalLinksSkeleton = () => (
  <ul className="flex flex-col divide-y">
    {['first', 'second'].map(row => (
      <li
        key={row}
        className="flex items-center justify-between gap-2 py-3"
      >
        <div className="flex min-w-0 flex-col gap-1">
          <Skeleton className="h-6 w-56 max-w-full" />
          <Skeleton className="h-5 w-24 rounded-4xl" />
        </div>
        <Skeleton className="size-9 rounded-4xl" />
      </li>
    ))}
  </ul>
)

const OralRegionalLinksEmpty = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>{m['oralContent.noRegionalLinks']()}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
