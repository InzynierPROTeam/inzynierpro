import type { WrittenRevisionSummary } from '@inzpro/api-contracts/modules/written-content/responses'
import { listWrittenRevisionsQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { Badge } from '@inzpro/ui/components/badge'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { authorName, changeKindName, originNames } from '~admin/features/content/utils/labels'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { useQuestionPage } from '../hooks/useQuestionPage'
import { revisionsRequest } from '../utils/requests'
import { questionRouteApi } from '../utils/routes'
import { QuestionBoundary } from './QuestionBoundary'

export const RevisionsSection = () => (
  <section
    aria-labelledby="question-history"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="question-history">{m['content.history']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <QuestionBoundary fallback={<RevisionsSkeleton />}>
      <RevisionsContent />
    </QuestionBoundary>
  </section>
)

const RevisionsContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()
  const { page, changePage } = useQuestionPage('revisionsPage')

  return (
    <SuspenseQuery
      options={listWrittenRevisionsQueryOptions(
        apiHttpClient,
        session.user.id,
        revisionsRequest(questionId, { revisionsPage: page }),
      )}
      isDataEmpty={() => false}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(revision => (
              <RevisionRow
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

type RevisionRowProps = { revision: WrittenRevisionSummary }

const RevisionRow: React.FC<RevisionRowProps> = ({ revision }) => (
  <li className="flex flex-col gap-1 py-3 text-sm">
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-medium">{formatTime(revision.createdAt)}</span>
      <Badge variant="outline">
        {revision.publishedAt === null ? m['content.draft']() : changeKindName(revision.changeKind)}
      </Badge>
      {revision.isCurrent && <Badge variant="secondary">{m['writtenContent.current']()}</Badge>}
      {revision.withdrawnAt && <Badge variant="destructive">{m['content.stateWithdrawn']()}</Badge>}
    </div>
    <span className="text-muted-foreground">
      {joinWithDivider([authorName(revision.authorName), originNames[revision.origin]()], ' · ')}
    </span>
  </li>
)

const RevisionsSkeleton = () => (
  <ul className="flex flex-col divide-y">
    {['first', 'second'].map(row => (
      <li
        key={row}
        className="flex flex-col gap-1 py-3 text-sm"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-5 w-24 rounded-4xl" />
        </div>
        <Skeleton className="h-5 w-48 max-w-full" />
      </li>
    ))}
  </ul>
)
