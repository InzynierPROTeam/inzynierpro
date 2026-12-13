import {
  ByteSize,
  ContentAssetId,
  ImageMediaType,
  maxImageUploadSize,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  hasDistinctAnswers,
  hasSingleCorrectAnswer,
  QuestionAnswerText,
  QuestionBodyText,
  QuestionDraftVersion,
  writtenAnswerCount,
} from '@inzpro/domain/modules/learning-content/question-draft'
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

export const ReferenceDocumentsQuery = CursorPagination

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

export const WrittenDraftContent = Schema.Struct({
  body: QuestionBodyText,
  answers: Schema.Array(WrittenDraftAnswer).check(
    Schema.isMinLength(writtenAnswerCount),
    Schema.isMaxLength(writtenAnswerCount),
    Schema.makeFilter(hasDistinctAnswers, { message: 'The answers must differ.' }),
    Schema.makeFilter(hasSingleCorrectAnswer, { message: 'Exactly one answer must be correct.' }),
  ),
  explanation: RichContent,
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

export const DiscardWrittenDraftQuery = Schema.Struct({
  version: Schema.FiniteFromString.pipe(Schema.decodeTo(QuestionDraftVersion)),
})

export const SetWrittenQuestionPathsPayload = Schema.Struct({
  pathIds: Schema.Array(QualificationPathId),
})
