import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { getOralRevisionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { SideBySide } from '~admin/features/content/components/SideBySide'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { oralQuestionRoute } from '../../utils/routes'
import { OralRevisionContent, OralRevisionSkeleton } from '../OralRevisionContent'
import { OralPublicationForm } from './OralPublicationForm'

type OralRepublicationProps = {
  draft: OralRevision
  publishedRevisionId: OralRevisionId
  onPublished: VoidFunction
}

export const OralRepublication: React.FC<OralRepublicationProps> = ({
  draft,
  publishedRevisionId,
  onPublished,
}) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()

  return (
    <SuspenseQueryWrapper fallback={<OralRepublicationSkeleton />}>
      <SuspenseQuery
        options={getOralRevisionQueryOptions(apiHttpClient, session.user.id, {
          params: { questionId, revisionId: publishedRevisionId },
        })}
        isDataEmpty={() => false}
      >
        {published => (
          <OralPublicationForm
            draft={draft}
            published={published}
            onPublished={onPublished}
          >
            <SideBySide
              first={
                <div className="flex min-w-0 flex-col gap-3">
                  <span className="font-medium">{m['content.publishedRevision']()}</span>
                  <OralRevisionContent revision={published} />
                </div>
              }
              second={
                <div className="flex min-w-0 flex-col gap-3">
                  <span className="font-medium">{m['content.draft']()}</span>
                  <OralRevisionContent revision={draft} />
                </div>
              }
            />
          </OralPublicationForm>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const OralRepublicationSkeleton = () => (
  <SideBySide
    first={<OralRevisionSkeleton />}
    second={<OralRevisionSkeleton />}
  />
)
