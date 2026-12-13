import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { getOralRevisionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { oralQuestionRoute } from '../../utils/routes'
import { OralRevisionContent } from '../OralRevisionContent'

type PublishedOralRevisionProps = { revisionId: OralRevisionId }

export const PublishedOralRevision: React.FC<PublishedOralRevisionProps> = ({ revisionId }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={getOralRevisionQueryOptions(apiHttpClient, session.user.id, {
        params: { questionId, revisionId },
      })}
      isDataEmpty={() => false}
    >
      {revision => <OralRevisionContent revision={revision} />}
    </SuspenseQuery>
  )
}
