import type { KnowledgeCheckDraftRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { staffRouteApi } from '~admin/features/staff/utils'

import { KnowledgeCheckRevisionContent } from './KnowledgeCheckRevisionContent'
import { PublishKnowledgeCheckDraft } from './PublishKnowledgeCheckDraft'

type KnowledgeCheckDraftReviewProps = {
  checkId: OralKnowledgeCheckId
  draft: KnowledgeCheckDraftRevision
}

export const KnowledgeCheckDraftReview: React.FC<KnowledgeCheckDraftReviewProps> = ({
  checkId,
  draft,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <KnowledgeCheckRevisionContent revision={draft} />
      {hasPermission(session, contentPublishPermission) && (
        <PublishKnowledgeCheckDraft
          checkId={checkId}
          draft={draft}
          disabled={false}
        />
      )}
    </div>
  )
}
