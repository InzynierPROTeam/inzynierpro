import { Uuid } from '@inzpro/domain/common/id'
import { ImageStatus, DecisionStatus } from '@inzpro/domain/modules/learning-content/image-request'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { Schema } from 'effect'

export const ContentProposalParams = Schema.Struct({ revisionId: Uuid })

export const ImageRequestParams = Schema.Struct({ status: ImageStatus })

export const ImageDecision = Schema.Struct({
  id: Uuid,
  status: DecisionStatus,
  reason: VerificationReasoning,
})
