import { Uuid } from '@inzpro/domain/common/id'
import {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  ImageField,
  ImageKind,
  ImageReason,
  ImagePlacement,
  ImageStatus,
  DecisionStatus,
  imageReviewStatuses,
} from '@inzpro/domain/modules/learning-content/image-request'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { Schema } from 'effect'

export const ImageProposal = Schema.Struct({
  questionId: Uuid,
  field: ImageField,
  checkId: Schema.optionalKey(Uuid),
  placement: ImagePlacement,
  kind: ImageKind,
  description: VerificationReasoning,
  reason: ImageReason,
  prompt: Schema.optionalKey(Schema.String.check(Schema.isPattern(/\S/))),
  editionId: Schema.optionalKey(DocumentEditionId),
  page: Schema.optionalKey(DocumentPageNumber),
})

export const ImageReview = Schema.Struct({
  id: Uuid,
  status: Schema.Literals(imageReviewStatuses),
  reason: VerificationReasoning,
})

export const ImageDecision = Schema.Struct({
  ...ImageReview.fields,
  status: DecisionStatus,
})

export const ImageRequest = Schema.Struct({
  id: Uuid,
  proposal: ImageProposal,
  status: ImageStatus,
  decisionReason: Schema.OptionFromNullOr(Schema.String),
  assetId: Schema.OptionFromNullOr(Uuid),
  draftId: Schema.OptionFromNullOr(Uuid),
})
