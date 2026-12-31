import {
  OpenWorkItemFilter,
  QuestionAnswerText,
  QuestionBodyText,
  QuestionDraftVersion,
  QuestionStateFilter,
  hasDistinctAnswers,
  hasSingleCorrectAnswer,
  questionSortColumns,
  writtenAnswerCount,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { catalogueSearch } from '~api-contracts/modules/content-catalogue/requests.js'
import { WrittenClassification } from '~api-contracts/modules/learning-content/requests.js'
import { RecallSource } from '~api-contracts/modules/learning-content/requests.js'
import { draftPathIds, draftReferences } from '~api-contracts/modules/learning-content/requests.js'
import { OffsetPagination, offsetSort } from '~api-contracts/utils/pagination.js'

export const WrittenQuestionCatalogueQuery = Schema.Struct({
  ...OffsetPagination.fields,
  ...offsetSort(questionSortColumns).fields,
  search: catalogueSearch,
  documentId: Schema.optional(ReferenceDocumentId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
})

export type WrittenQuestionCatalogueQuery = typeof WrittenQuestionCatalogueQuery.Type

export const WrittenQuestionParams = Schema.Struct({ questionId: WrittenQuestionId })

export const WrittenDraftParams = Schema.Struct({
  questionId: WrittenQuestionId,
  revisionId: QuestionRevisionId,
})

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
  classification: Schema.optionalKey(Schema.NullOr(WrittenClassification)),
  explanation: RichContent,
  references: draftReferences,
})

export type WrittenDraftContent = typeof WrittenDraftContent.Type

export const CreateWrittenQuestionPayload = Schema.Struct({
  recall: Schema.optional(RecallSource),
  documentId: ReferenceDocumentId,
  pathIds: draftPathIds,
  ...WrittenDraftContent.fields,
})

export type CreateWrittenQuestionPayload = typeof CreateWrittenQuestionPayload.Type

export const SaveWrittenDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  ...WrittenDraftContent.fields,
})

export type SaveWrittenDraftPayload = typeof SaveWrittenDraftPayload.Type
