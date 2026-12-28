import type { PublishedKnowledgeCheckRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { listKnowledgeCheckRevisionsQueryOptions } from '@inzpro/queries/modules/knowledge-check-content/queries'
import { Badge } from '@inzpro/ui/components/badge'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { formatDateTime } from '@inzpro/utils/date'
import { useState } from 'react'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { knowledgeCheckRevisionsRequest } from '../utils/requests'
import { oralQuestionRoute } from '../utils/routes'
import { KnowledgeCheckRevisionContent } from './KnowledgeCheckRevisionContent'
import { WithdrawKnowledgeCheck } from './WithdrawKnowledgeCheck'

type KnowledgeCheckRevisionsProps = {
  checkId: OralKnowledgeCheckId
  currentRevisionId: OralKnowledgeCheckRevisionId
}

export const KnowledgeCheckRevisions: React.FC<KnowledgeCheckRevisionsProps> = ({
  checkId,
  currentRevisionId,
}) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()
  const [page, setPage] = useState(PageNumber.make(1))

  return (
    <SuspenseQueryWrapper fallback={<KnowledgeCheckRevisionsSkeleton />}>
      <SuspenseQuery
        options={listKnowledgeCheckRevisionsQueryOptions(
          apiHttpClient,
          session.user.id,
          knowledgeCheckRevisionsRequest(questionId, checkId, page),
        )}
        isDataEmpty={({ meta }) => meta.total === 0}
      >
        {({ data, meta }) => (
          <>
            <ul className="flex flex-col divide-y border-t">
              {data.map(revision => (
                <KnowledgeCheckRevisionRow
                  key={revision.revisionId}
                  checkId={checkId}
                  revision={revision}
                  isCurrent={revision.revisionId === currentRevisionId}
                />
              ))}
            </ul>
            <PageControls
              meta={meta}
              onPageChange={next => setPage(PageNumber.make(next))}
            />
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type KnowledgeCheckRevisionRowProps = {
  checkId: OralKnowledgeCheckId
  revision: PublishedKnowledgeCheckRevision
  isCurrent: boolean
}

const KnowledgeCheckRevisionRow: React.FC<KnowledgeCheckRevisionRowProps> = ({
  checkId,
  revision,
  isCurrent,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <li className="flex min-w-0 flex-col gap-3 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{formatDateTime(revision.publishedAt)}</span>
        {isCurrent && (
          <Badge variant="secondary">{m['knowledgeCheckContent.currentRevision']()}</Badge>
        )}
        {revision.withdrawnAt !== null && (
          <Badge variant="outline-destructive">{m['content.stateWithdrawn']()}</Badge>
        )}
      </div>
      <KnowledgeCheckRevisionContent revision={revision} />
      {!isCurrent &&
        revision.withdrawnAt === null &&
        hasPermission(session, contentPublishPermission) && (
          <div className="flex">
            <WithdrawKnowledgeCheck
              checkId={checkId}
              revisionId={revision.revisionId}
              title={m['knowledgeCheckContent.withdrawEarlierTitle']()}
              description={m['knowledgeCheckContent.withdrawEarlierDescription']()}
            />
          </div>
        )}
    </li>
  )
}

const KnowledgeCheckRevisionsSkeleton = () => (
  <ul className="flex flex-col divide-y border-t">
    {['first', 'second'].map(row => (
      <li
        key={row}
        className="flex flex-col gap-3 py-4"
      >
        <Skeleton className="h-5 w-48 max-w-full" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </li>
    ))}
  </ul>
)
