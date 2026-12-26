import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OutdatedVerificationNotice } from '~admin/features/content/components/OutdatedVerificationNotice'

import { OralRevisionContent, OralRevisionSkeleton } from '../OralRevisionContent'
import { OralDraftDecisions, OralDraftDecisionsSkeleton } from './OralDraftDecisions'

type OralDraftReviewProps = {
  revision: OralRevision
  publishedRevisionId: OralRevisionId | null
}

export const OralDraftReview: React.FC<OralDraftReviewProps> = ({
  revision,
  publishedRevisionId,
}) => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <OralRevisionContent revision={revision} />
    <OutdatedVerificationNotice revision={revision} />
    <div className="flex flex-wrap gap-2">
      <OralDraftDecisions
        revision={revision}
        publishedRevisionId={publishedRevisionId}
        disabled={false}
      />
    </div>
  </div>
)

export const OralDraftReviewSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <OralRevisionSkeleton />
    <div className="flex flex-wrap gap-2">
      <OralDraftDecisionsSkeleton />
    </div>
  </div>
)
