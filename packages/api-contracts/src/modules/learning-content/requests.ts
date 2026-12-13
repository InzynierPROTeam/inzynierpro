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
  hasDistinctAnswers,
  expertVerification,
  hasSingleCorrectAnswer,
  QuestionAnswerText,
  QuestionBodyText,
  QuestionDraftVersion,
  sourceVerification,
  VerificationReasoning,
  WithdrawalReason,
  writtenAnswerCount,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  hasDistinctReferences,
  maximumQuestionReferences,
  QuestionReferenceKind,
  QuestionReferencePosition,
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
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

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

export const WrittenDraftAnswer = Schema.Struct({
  text: QuestionAnswerText,
  isCorrect: Schema.Boolean,
})

export type WrittenDraftAnswer = typeof WrittenDraftAnswer.Type

export const WrittenDraftReference = Schema.Struct({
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

export type WrittenDraftReference = typeof WrittenDraftReference.Type

export const WrittenDraftContent = Schema.Struct({
  body: QuestionBodyText,
  answers: Schema.Array(WrittenDraftAnswer).check(
    Schema.isMinLength(writtenAnswerCount),
    Schema.isMaxLength(writtenAnswerCount),
    Schema.makeFilter(hasDistinctAnswers, { message: 'The answers must differ.' }),
    Schema.makeFilter(hasSingleCorrectAnswer, { message: 'Exactly one answer must be correct.' }),
  ),
  explanation: RichContent,
  references: Schema.Array(WrittenDraftReference).check(
    Schema.isMaxLength(maximumQuestionReferences),
    Schema.makeFilter(hasDistinctReferences, { message: 'The references must differ.' }),
  ),
})

export type WrittenDraftContent = typeof WrittenDraftContent.Type

export const WrittenQuestionParams = Schema.Struct({ questionId: WrittenQuestionId })

export const WrittenDraftParams = Schema.Struct({
  questionId: WrittenQuestionId,
  revisionId: QuestionRevisionId,
})

export const CreateWrittenQuestionPayload = Schema.Struct({
  documentId: ReferenceDocumentId,
  pathIds: Schema.optionalKey(Schema.Array(QualificationPathId)),
  ...WrittenDraftContent.fields,
})

export type CreateWrittenQuestionPayload = typeof CreateWrittenQuestionPayload.Type

export const SaveWrittenDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  ...WrittenDraftContent.fields,
})

export type SaveWrittenDraftPayload = typeof SaveWrittenDraftPayload.Type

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

export const VerifyWrittenDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  verification: DraftVerification,
})

export type VerifyWrittenDraftPayload = typeof VerifyWrittenDraftPayload.Type

export const PublishWrittenDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  // CONTRACT: Null for the first publication of a question, and only then.
  changeKind: Schema.NullOr(RevisionChangeKind),
})

export type PublishWrittenDraftPayload = typeof PublishWrittenDraftPayload.Type

export const WithdrawWrittenRevisionPayload = Schema.Struct({ reason: WithdrawalReason })

export type WithdrawWrittenRevisionPayload = typeof WithdrawWrittenRevisionPayload.Type

export const DiscardWrittenDraftQuery = Schema.Struct({
  version: Schema.FiniteFromString.pipe(Schema.decodeTo(QuestionDraftVersion)),
})

export const SetWrittenQuestionPathsPayload = Schema.Struct({
  pathIds: Schema.Array(QualificationPathId),
})
