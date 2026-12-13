import type { OralQuestionDetails } from '@inzpro/api-contracts/modules/oral-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { oralQuestionRoute } from '../../utils/routes'
import { OralDraftEditorSkeleton } from './OralDraftEditor'
import { OralDraftReviewSkeleton } from './OralDraftReview'
import { OralDraftRevision } from './OralDraftRevision'

const draftOf = ({ draft, publishedRevisionId }: OralQuestionDetails) =>
  draft && { revisionId: draft.revisionId, publishedRevisionId }

export const OralDraftContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: draftOf,
      }}
      isDataEmpty={Predicate.isNull}
      noDataFallback={null}
    >
      {({ revisionId, publishedRevisionId }) => (
        <>
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle id="oral-question-draft">
                {m['content.draft']()}
              </SectionHeaderTitle>
            </SectionHeaderContent>
          </SectionHeader>
          <SuspenseQueryWrapper
            fallback={
              hasPermission(session, contentEditPermission) ? (
                <OralDraftEditorSkeleton />
              ) : (
                <OralDraftReviewSkeleton />
              )
            }
          >
            <OralDraftRevision
              revisionId={revisionId}
              publishedRevisionId={publishedRevisionId}
            />
          </SuspenseQueryWrapper>
        </>
      )}
    </SuspenseQuery>
  )
}
