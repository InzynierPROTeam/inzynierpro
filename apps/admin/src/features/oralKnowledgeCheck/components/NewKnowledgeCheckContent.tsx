import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { offeredRevisionOf } from '../utils/knowledge-check'
import { newKnowledgeCheckRoute } from '../utils/routes'
import { KnowledgeCheckBasis, KnowledgeCheckBasisSkeleton } from './KnowledgeCheckBasis'
import { NewKnowledgeCheckForm, NewKnowledgeCheckFormSkeleton } from './NewKnowledgeCheckForm'

export const NewKnowledgeCheckContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = newKnowledgeCheckRoute.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: offeredRevisionOf,
      }}
      isDataEmpty={Predicate.isNull}
      noDataFallback={<KnowledgeCheckBasisUnavailableNotice />}
    >
      {revisionId => (
        <>
          <SuspenseQueryWrapper fallback={<KnowledgeCheckBasisSkeleton />}>
            <KnowledgeCheckBasis revisionId={revisionId} />
          </SuspenseQueryWrapper>
          <NewKnowledgeCheckForm />
        </>
      )}
    </SuspenseQuery>
  )
}

export const NewKnowledgeCheckContentSkeleton = () => (
  <>
    <KnowledgeCheckBasisSkeleton />
    <NewKnowledgeCheckFormSkeleton />
  </>
)

const KnowledgeCheckBasisUnavailableNotice = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>{m['knowledgeCheckContent.basisUnavailable']()}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
