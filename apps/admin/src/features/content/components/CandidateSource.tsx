import type { RecallSource } from '@inzpro/api-contracts/modules/learning-content/requests'
import type { WorkSourcesResponse } from '@inzpro/api-contracts/modules/work-items/responses'
import { assessmentCandidate } from '@inzpro/domain/modules/work-items/work-item'
import { listWorkSourcesQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Empty, EmptyDescription } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import type { RecallSearch } from '../validation'

export type Candidate = { recall: RecallSource; text: string }

type CandidateSourceProps = {
  search: RecallSearch
  children: (candidate: Candidate | null) => React.ReactNode
}

export const CandidateSource = ({
  search: { recall, sourcePage },
  children,
}: CandidateSourceProps) => {
  const { session } = staffRouteApi.useRouteContext()

  if (!recall) {
    return children(null)
  }

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-64 w-full max-w-3xl" />}>
      <SuspenseQuery
        options={{
          ...listWorkSourcesQueryOptions(apiHttpClient, session.user.id, {
            params: { id: recall.itemId },
            query: { page: sourcePage },
          }),
          select: (sources: WorkSourcesResponse) =>
            sources.data
              .find(source => source.attached && source.id === recall.sourceId)
              ?.recalls.find(
                question =>
                  question.position === recall.position &&
                  question.assessment === assessmentCandidate,
              ) ?? null,
        }}
        isDataEmpty={Predicate.isNull}
        noDataFallback={
          <Empty>
            <EmptyDescription>{m['work.candidateUnavailable']()}</EmptyDescription>
          </Empty>
        }
      >
        {candidate => children({ recall, text: candidate.text })}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
