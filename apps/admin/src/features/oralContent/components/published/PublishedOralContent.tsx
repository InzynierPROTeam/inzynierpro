import type { OralQuestionDetails } from '@inzpro/api-contracts/modules/oral-content/responses'
import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import { publishedQuestionState } from '@inzpro/domain/modules/learning-content/question-draft'
import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { oralQuestionRoute } from '../../utils/routes'
import { OralRevisionSkeleton } from '../OralRevisionContent'
import { WithdrawOralRevision } from '../WithdrawOralRevision'
import { PublishedOralRevision } from './PublishedOralRevision'

const publishedOf = ({ publishedRevisionId, state }: OralQuestionDetails) =>
  publishedRevisionId && {
    revisionId: publishedRevisionId,
    isPublished: state === publishedQuestionState,
  }

export const PublishedOralContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: publishedOf,
      }}
      isDataEmpty={Predicate.isNull}
      noDataFallback={null}
    >
      {({ revisionId, isPublished }) => (
        <>
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle id="oral-question-published">
                {m['content.publishedRevision']()}
              </SectionHeaderTitle>
            </SectionHeaderContent>
            {isPublished && hasPermission(session, contentPublishPermission) && (
              <SectionHeaderActions>
                <WithdrawOralRevision revisionId={revisionId} />
              </SectionHeaderActions>
            )}
          </SectionHeader>
          <SuspenseQueryWrapper fallback={<OralRevisionSkeleton />}>
            <PublishedOralRevision revisionId={revisionId} />
          </SuspenseQueryWrapper>
        </>
      )}
    </SuspenseQuery>
  )
}
