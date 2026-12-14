import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { offeredRevisionOf } from '../utils/knowledge-check'
import { oralQuestionRoute } from '../utils/routes'

type OfferedOralRevisionProps = {
  children: (revisionId: OralRevisionId | null) => React.ReactNode
}

export const OfferedOralRevision: React.FC<OfferedOralRevisionProps> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-32 rounded-4xl" />}>
      <SuspenseQuery
        options={{
          ...getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
          select: question => ({ revisionId: offeredRevisionOf(question) }),
        }}
        isDataEmpty={() => false}
      >
        {({ revisionId }) => children(revisionId)}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
