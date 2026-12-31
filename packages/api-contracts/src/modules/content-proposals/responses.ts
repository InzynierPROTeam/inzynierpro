import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  ImageField,
  ImageKind,
  ImageReason,
  ImagePlacement,
  ImageStatus,
} from '@inzpro/domain/modules/learning-content/image-request'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'

export const ContentProposalChange = Schema.Struct({
  before: Schema.String,
  after: Schema.String,
})

export type ContentProposalChange = typeof ContentProposalChange.Type

export const ContentProposalSource = Schema.Struct({
  documentId: ReferenceDocumentId,
  documentAbbreviation: Schema.String,
  address: DocumentSectionAddress,
  editionLabel: Schema.String,
  currentEditionLabel: Schema.String,
  changed: Schema.Boolean,
  change: Schema.NullOr(ContentProposalChange),
})

export type ContentProposalSource = typeof ContentProposalSource.Type

export const ContentProposal = Schema.Struct({
  candidateIds: Schema.Array(Uuid),
  revisionId: Uuid,
  authorName: Schema.NullOr(Schema.String),
  createdAt: UtcIsoDateTime,
  guidelinesVersions: Schema.NonEmptyArray(
    Schema.Struct({ kind: GuidelinesKind, version: GuidelinesVersionNumber }),
  ),
  workItemId: WorkItemId,
  awaitsCompatibilityCheck: Schema.Boolean,
  clearedAt: Schema.NullOr(UtcIsoDateTime),
  clearedByName: Schema.NullOr(Schema.String),
  sources: Schema.Array(ContentProposalSource),
  questionChange: Schema.NullOr(ContentProposalChange),
})

export type ContentProposal = typeof ContentProposal.Type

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

export const ImageRequest = Schema.Struct({
  id: Uuid,
  proposal: ImageProposal,
  status: ImageStatus,
  decisionReason: Schema.NullOr(Schema.String),
  assetId: Schema.NullOr(Uuid),
  draftId: Schema.NullOr(Uuid),
})

export const EditorialQueues = Schema.Struct({
  editing: Schema.Int,
  needsReview: Schema.Int,
  candidates: Schema.Int,
  converted: Schema.Int,
  verification: Schema.Int,
  corrections: Schema.Int,
  images: Schema.Int,
  published: Schema.Int,
  verified: Schema.Int,
})
