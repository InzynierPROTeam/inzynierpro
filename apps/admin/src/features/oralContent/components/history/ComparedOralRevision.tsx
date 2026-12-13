import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { getOralRevisionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { oralQuestionRoute } from '../../utils/routes'
import { OralRevisionContent } from '../OralRevisionContent'
import { WithdrawOralRevision } from '../WithdrawOralRevision'

type ComparedOralRevisionProps = { revisionId: OralRevisionId }

export const ComparedOralRevision: React.FC<ComparedOralRevisionProps> = ({ revisionId }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={getOralRevisionQueryOptions(apiHttpClient, session.user.id, {
        params: { questionId, revisionId },
      })}
      isDataEmpty={() => false}
    >
      {revision => (
        <>
          <OralRevisionContent revision={revision} />
          {!revision.isCurrent &&
            revision.publishedAt &&
            !revision.withdrawnAt &&
            hasPermission(session, contentPublishPermission) && (
              <div>
                <WithdrawOralRevision revisionId={revision.revisionId} />
              </div>
            )}
        </>
      )}
    </SuspenseQuery>
  )
}
