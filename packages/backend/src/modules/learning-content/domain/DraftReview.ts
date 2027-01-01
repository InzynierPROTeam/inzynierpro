import { DateTimeUtc } from '@inzpro/domain/common/date-time'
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
  DraftQueue,
  VerificationReasoning,
  adminVerification,
  mcpVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { Schema, Option } from 'effect'

export const ReviewTarget = Schema.Struct({
  kind: Schema.Literals([writtenQuestionRevision, oralQuestionRevision]),
  questionId: Uuid,
  revisionId: Uuid,
  version: QuestionDraftVersion,
})

export const blockDraft = 'needs_review'
export const releaseDraft = 'release'

export const draftRoutingActions = [blockDraft, releaseDraft] as const

export const DraftRoutingAction = Schema.Literals(draftRoutingActions)

export const DraftRouting = Schema.Struct({
  ...ReviewTarget.fields,
  state: DraftQueue,
  action: DraftRoutingAction,
  reason: VerificationReasoning,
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
  clientId: Schema.OptionFromNullOr(OauthClientKey),
  guidelinesVersions: Schema.Array(ReviewGuidelines),
  reasons: Schema.Array(VerificationReasoning),
  quotes: Schema.Array(DraftQuote),
  noChecksReason: Schema.OptionFromNullOr(VerificationReasoning),
})

export type DraftReview = typeof DraftReview.Type

export const DraftHistoryEntry = Schema.Union([
  Schema.Struct({
    version: QuestionDraftVersion,
    failedReview: Schema.OptionFromNullOr(DraftReview),
    correctedAt: DateTimeUtc,
    clientId: OauthClientKey,
    guidelinesVersions: Schema.Array(ReviewGuidelines),
  }),
  Schema.Struct({
    version: QuestionDraftVersion,
    action: DraftRoutingAction,
    reason: VerificationReasoning,
    at: DateTimeUtc,
    clientId: Schema.NullOr(OauthClientKey),
  }),
])

export const DraftRelease = Schema.Struct({
  ...ReviewTarget.fields,
  reason: VerificationReasoning,
  at: DateTimeUtc,
})

export const adminDraftReview: DraftReview = {
  origin: adminVerification,
  clientId: Option.none(),
  guidelinesVersions: [],
  reasons: [],
  quotes: [],
  noChecksReason: Option.none(),
}
