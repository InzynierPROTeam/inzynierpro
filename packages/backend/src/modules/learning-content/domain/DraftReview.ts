import { Uuid } from '@inzpro/domain/common/id'
import {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  writtenQuestionRevision,
  oralQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  VerificationReasoning,
  adminVerification,
  mcpVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { Schema } from 'effect'

export const ReviewTarget = Schema.Struct({
  kind: Schema.Literals([writtenQuestionRevision, oralQuestionRevision]),
  questionId: Uuid,
  revisionId: Uuid,
  version: QuestionDraftVersion,
})

export const ClaimedDraft = Schema.Struct({
  ...ReviewTarget.fields,
  reasons: Schema.Array(Schema.String),
})

export const ReviewGuidelines = Schema.Struct({
  kind: GuidelinesKind,
  version: GuidelinesVersionNumber,
})

export const DraftQuote = Schema.Struct({
  position: QuestionReferencePosition,
  editionId: DocumentEditionId,
  address: DocumentSectionAddress,
  quote: VerificationReasoning,
})

export const DraftReview = Schema.Struct({
  checkRevisionIds: Schema.optionalKey(Schema.Array(Uuid)),
  origin: Schema.Literals([adminVerification, mcpVerification]),
  clientId: Schema.NullOr(OauthClientKey),
  guidelinesVersions: Schema.Array(ReviewGuidelines),
  reasons: Schema.Array(VerificationReasoning),
  quotes: Schema.Array(DraftQuote),
  noChecksReason: Schema.NullOr(VerificationReasoning),
})

export type DraftReview = typeof DraftReview.Type

export const adminDraftReview: DraftReview = {
  origin: adminVerification,
  clientId: null,
  guidelinesVersions: [],
  reasons: [],
  quotes: [],
  noChecksReason: null,
}
