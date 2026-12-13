import type { WrittenPathChangeEntry } from '@inzpro/api-contracts/modules/written-content/responses'
import { addedPathChange } from '@inzpro/domain/modules/learning-content/question-draft'
import { listWrittenPathChangesQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { Empty, EmptyDescription, EmptyHeader } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { authorName } from '~admin/features/content/utils/labels'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { useQuestionPage } from '../hooks/useQuestionPage'
import { pathChangesRequest } from '../utils/requests'
import { questionRouteApi } from '../utils/routes'
import { QuestionBoundary } from './QuestionBoundary'

export const PathHistorySection = () => (
  <section
    aria-labelledby="question-path-history"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="question-path-history">
          {m['writtenContent.pathHistory']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <QuestionBoundary fallback={<PathHistorySkeleton />}>
      <PathHistoryContent />
    </QuestionBoundary>
  </section>
)

const PathHistoryContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()
  const { page, changePage } = useQuestionPage('pathChangesPage')

  return (
    <SuspenseQuery
      options={listWrittenPathChangesQueryOptions(
        apiHttpClient,
        session.user.id,
        pathChangesRequest(questionId, { pathChangesPage: page }),
      )}
      isDataEmpty={response => response.meta.total === 0}
      noDataFallback={<PathHistoryEmpty />}
    >
      {({ data, meta }) => (
        <>
          <ul className="flex flex-col divide-y">
            {data.map(entry => (
              <PathChangeRow
                key={entry.id}
                entry={entry}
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

type PathChangeRowProps = { entry: WrittenPathChangeEntry }

const PathChangeRow: React.FC<PathChangeRowProps> = ({ entry }) => (
  <li className="flex flex-col gap-1 py-3 text-sm">
    <span>
      {entry.change === addedPathChange
        ? m['writtenContent.pathAdded']({ path: entry.pathName })
        : m['writtenContent.pathRemoved']({ path: entry.pathName })}
    </span>
    <span className="text-muted-foreground">
      {joinWithDivider([authorName(entry.actorName), formatTime(entry.changedAt)], ' · ')}
    </span>
  </li>
)

const PathHistorySkeleton = () => (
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

const PathHistoryEmpty = () => (
  <Empty>
    <EmptyHeader>
      <EmptyDescription>{m['writtenContent.pathHistoryEmpty']()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
