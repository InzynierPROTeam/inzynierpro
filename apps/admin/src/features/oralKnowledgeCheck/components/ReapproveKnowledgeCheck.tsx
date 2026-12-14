import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'

import { OfferedOralRevision } from './OfferedOralRevision'
import { ReapproveKnowledgeCheckButton } from './ReapproveKnowledgeCheckButton'

type ReapproveKnowledgeCheckProps = {
  checkId: OralKnowledgeCheckId
  revisionId: OralKnowledgeCheckRevisionId
}

export const ReapproveKnowledgeCheck: React.FC<ReapproveKnowledgeCheckProps> = ({
  checkId,
  revisionId,
}) => (
  <OfferedOralRevision>
    {offeredRevisionId =>
      offeredRevisionId && (
        <ReapproveKnowledgeCheckButton
          checkId={checkId}
          revisionId={revisionId}
          oralRevisionId={offeredRevisionId}
        />
      )
    }
  </OfferedOralRevision>
)
