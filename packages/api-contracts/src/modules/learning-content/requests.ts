import {
  ByteSize,
  ContentAssetId,
  ImageMediaType,
  maxImageUploadSize,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  QuestionDraftVersion,
  VerificationReasoning,
  WithdrawalReason,
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  QuestionReferenceKind,
  QuestionReferencePosition,
  hasDistinctReferences,
  maximumQuestionReferences,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  RecalledQuestionSetId,
  RecalledQuestionPosition,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { RichContent, hasRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const WrittenQuestionParams = Schema.Struct({ questionId: WrittenQuestionId })

export const WrittenDraftParams = Schema.Struct({
  questionId: WrittenQuestionId,
  revisionId: QuestionRevisionId,
})

export const OralQuestionParams = Schema.Struct({ questionId: OralQuestionId })

export const OralDraftParams = Schema.Struct({
  ...OralQuestionParams.fields,
  revisionId: OralRevisionId,
})

export const GetReferenceDocumentsParams = Schema.Struct({
  qualificationPathId: QualificationPathId,
})

export const GetReferenceDocumentParams = Schema.Struct({
  qualificationPathId: QualificationPathId,
  code: ReferenceDocumentCode,
})

export const LinkedQuestionsQuery = Schema.Struct({
  address: DocumentSectionAddress,
  ...CursorPagination.fields,
})

export const RequestContentUploadPayload = Schema.Struct({
  mediaType: ImageMediaType,
  size: ByteSize.check(Schema.isLessThanOrEqualTo(maxImageUploadSize)),
})

export const ContentUploadParams = Schema.Struct({ assetId: ContentAssetId })

export const DraftReference = Schema.Struct({
  documentId: ReferenceDocumentId,
  address: Schema.NullOr(DocumentSectionAddress),
  page: Schema.NullOr(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
}).check(
  Schema.makeFilter(reference => reference.address === null || reference.page === null, {
    message: 'A reference cites an address or a page, not both.',
  }),
)

export type DraftReference = typeof DraftReference.Type

export const draftReferences = Schema.Array(DraftReference).check(
  Schema.isMaxLength(maximumQuestionReferences),
  Schema.makeFilter(hasDistinctReferences, { message: 'The references must differ.' }),
)

export const draftRichContent = RichContent.check(
  Schema.makeFilter(hasRichContent, { message: 'Enter text or add an image.' }),
)

export const draftPathIds = Schema.optionalKey(Schema.Array(QualificationPathId))

export const ReferenceVerification = Schema.Struct({
  position: QuestionReferencePosition,
  editionId: DocumentEditionId,
  reasoning: VerificationReasoning,
})

export type ReferenceVerification = typeof ReferenceVerification.Type

export const DraftVerification = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal(sourceVerification),
    references: Schema.Array(ReferenceVerification).check(
      Schema.isMaxLength(maximumQuestionReferences),
    ),
  }),
  Schema.Struct({ kind: Schema.Literal(expertVerification), reasoning: VerificationReasoning }),
])

export type DraftVerification = typeof DraftVerification.Type

export const VerifyDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  verification: DraftVerification,
})

export type VerifyDraftPayload = typeof VerifyDraftPayload.Type

export const PublishDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  // CONTRACT: Null for the first publication of a question, and only then.
  changeKind: Schema.NullOr(RevisionChangeKind),
})

export type PublishDraftPayload = typeof PublishDraftPayload.Type

export const WithdrawRevisionPayload = Schema.Struct({ reason: WithdrawalReason })

export type WithdrawRevisionPayload = typeof WithdrawRevisionPayload.Type

export const DiscardDraftQuery = Schema.Struct({
  version: Schema.FiniteFromString.pipe(Schema.decodeTo(QuestionDraftVersion)),
})

export const SetQuestionPathsPayload = Schema.Struct({
  pathIds: Schema.Array(QualificationPathId),
})

export const OpenDraftQuery = Schema.Struct({ workItemId: Schema.optional(WorkItemId) })

export const RecallSource = Schema.Struct({
  itemId: WorkItemId,
  sourceId: RecalledQuestionSetId,
  position: RecalledQuestionPosition,
})

export type RecallSource = typeof RecallSource.Type
