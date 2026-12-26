import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { OutdatedVerificationNotice } from '~admin/features/content/components/OutdatedVerificationNotice'

import { DraftDecisions, DraftDecisionsSkeleton } from './DraftDecisions'
import { RevisionContent, RevisionContentSkeleton } from './RevisionContent'

export const DraftReviewSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <RevisionContentSkeleton />
    <div className="flex flex-wrap gap-2">
      <DraftDecisionsSkeleton />
    </div>
  </div>
)

type DraftReviewProps = {
  revision: WrittenRevision
  publishedRevisionId: QuestionRevisionId | null
}

export const DraftReview: React.FC<DraftReviewProps> = ({ revision, publishedRevisionId }) => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <RevisionContent revision={revision} />
    <OutdatedVerificationNotice revision={revision} />
    <div className="flex flex-wrap gap-2">
      <DraftDecisions
        revision={revision}
        publishedRevisionId={publishedRevisionId}
        disabled={false}
      />
    </div>
  </div>
)
