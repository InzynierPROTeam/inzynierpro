import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { getOralRevisionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { ContentProposalNotice } from '~admin/features/content/components/ContentProposalNotice'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { oralQuestionRoute } from '../../utils/routes'
import { OralDraftEditor } from './OralDraftEditor'
import { OralDraftReview } from './OralDraftReview'

type OralDraftRevisionProps = {
  revisionId: OralRevisionId
  publishedRevisionId: OralRevisionId | null
}

export const OralDraftRevision: React.FC<OralDraftRevisionProps> = ({
  revisionId,
  publishedRevisionId,
}) => {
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
          <ContentProposalNotice revisionId={revision.revisionId} />
          {hasPermission(session, contentEditPermission) ? (
            <OralDraftEditor
              key={revision.revisionId}
              revision={revision}
              publishedRevisionId={publishedRevisionId}
            />
          ) : (
            <OralDraftReview
              revision={revision}
              publishedRevisionId={publishedRevisionId}
            />
          )}
        </>
      )}
    </SuspenseQuery>
  )
}
