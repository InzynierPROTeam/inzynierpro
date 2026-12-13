import type { QuestionWorkItem } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { listWrittenWorkItemsQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { Badge } from '@inzpro/ui/components/badge'
import { Empty, EmptyDescription, EmptyHeader } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { label } from '~admin/features/work/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { useQuestionPage } from '../hooks/useQuestionPage'
import { workItemsRequest } from '../utils/requests'
import { questionRouteApi } from '../utils/routes'
import { QuestionBoundary } from './QuestionBoundary'

export const WorkItemsSection = () => (
  <section
    aria-labelledby="question-work-items"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="question-work-items">{m['content.workItems']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <QuestionBoundary fallback={<WorkItemsSkeleton />}>
      <WorkItemsContent />
    </QuestionBoundary>
  </section>
)

const WorkItemsContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()
  const { page, changePage } = useQuestionPage('workItemsPage')

  return (
    <SuspenseQuery
      options={listWrittenWorkItemsQueryOptions(
        apiHttpClient,
        session.user.id,
        workItemsRequest(questionId, { workItemsPage: page }),
      )}
      isDataEmpty={response => response.meta.total === 0}
      noDataFallback={<WorkItemsEmpty />}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(item => (
              <WorkItemRow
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

type WorkItemRowProps = { item: QuestionWorkItem }

const WorkItemRow: React.FC<WorkItemRowProps> = ({ item }) => (
  <li className="flex flex-col gap-1 py-3 text-sm">
    <div className="flex flex-wrap items-center gap-2">
      <WorkItemName item={item} />
      <Badge variant="outline">{label(item.status)}</Badge>
    </div>
    <span className="text-muted-foreground">
      {joinWithDivider([label(item.priority), formatTime(item.createdAt)], ' · ')}
    </span>
  </li>
)

const WorkItemName: React.FC<WorkItemRowProps> = ({ item }) => {
  const { session } = staffRouteApi.useRouteContext()
  const name = item.title ?? label(item.kind)

  if (!hasPermission(session, workItemsHandlePermission)) {
    return <span className="font-medium [overflow-wrap:anywhere]">{name}</span>
  }

  return (
    <Link
      to="/work/$id"
      params={{ id: item.id }}
      className="font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline"
    >
      {name}
    </Link>
  )
}

const WorkItemsSkeleton = () => (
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

const WorkItemsEmpty = () => (
  <Empty>
    <EmptyHeader>
      <EmptyDescription>{m['writtenContent.workItemsEmpty']()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
