import type { KnowledgeCheckDraftRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { m } from '~admin/paraglide/messages.js'

import { OfferedOralRevision } from './OfferedOralRevision'
import { PublishKnowledgeCheckDialog } from './PublishKnowledgeCheckDialog'

type PublishKnowledgeCheckDraftProps = {
  checkId: OralKnowledgeCheckId
  draft: KnowledgeCheckDraftRevision
  disabled: boolean
}

export const PublishKnowledgeCheckDraft: React.FC<PublishKnowledgeCheckDraftProps> = ({
  checkId,
  draft,
  disabled,
}) => (
  <OfferedOralRevision>
    {offeredRevisionId =>
      offeredRevisionId === null ? (
        <p className="text-muted-foreground w-full text-sm">
          {m['knowledgeCheckContent.basisUnavailable']()}
        </p>
      ) : (
        <PublishKnowledgeCheckDialog
          checkId={checkId}
          draft={draft}
          offeredRevisionId={offeredRevisionId}
          disabled={disabled}
        />
      )
    }
  </OfferedOralRevision>
)
