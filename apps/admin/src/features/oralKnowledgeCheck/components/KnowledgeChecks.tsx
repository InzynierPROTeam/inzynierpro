import { listOralKnowledgeChecksQueryOptions } from '@inzpro/queries/modules/knowledge-check-content/queries'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useKnowledgeChecksPage } from '../hooks/useKnowledgeChecksPage'
import { knowledgeChecksRequest } from '../utils/requests'
import { oralQuestionRoute } from '../utils/routes'
import { KnowledgeCheckItem } from './KnowledgeCheckItem'

export const KnowledgeChecks = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()
  const { page, changePage } = useKnowledgeChecksPage()

  return (
    <SuspenseQuery
      options={listOralKnowledgeChecksQueryOptions(
        apiHttpClient,
        session.user.id,
        knowledgeChecksRequest(params.questionId, { checksPage: page }),
      )}
      isDataEmpty={({ meta }) => meta.total === 0}
      noDataFallback={<KnowledgeChecksEmpty />}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(check => (
              <KnowledgeCheckItem
                key={check.checkId}
                check={check}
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

export const KnowledgeChecksSkeleton = () => (
  <ul className="flex flex-col divide-y">
    {['first', 'second'].map(row => (
      <li
        key={row}
        className="flex flex-col gap-4 py-4"
      >
        <Skeleton className="h-5 w-48 max-w-full rounded-4xl" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </li>
    ))}
  </ul>
)

const KnowledgeChecksEmpty = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>{m['knowledgeCheckContent.none']()}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
