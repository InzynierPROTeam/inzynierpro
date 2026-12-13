import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  maximumQuestionSearchLength,
  OpenWorkItemFilter,
  questionSortColumns,
  QuestionStateFilter,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { OffsetPagination, offsetSort } from '~api-contracts/utils/pagination.js'

const search = Schema.optional(Schema.String.check(Schema.isMaxLength(maximumQuestionSearchLength)))

export const WrittenQuestionCatalogueQuery = Schema.Struct({
  ...OffsetPagination.fields,
  ...offsetSort(questionSortColumns).fields,
  search,
  documentId: Schema.optional(ReferenceDocumentId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
})

export type WrittenQuestionCatalogueQuery = typeof WrittenQuestionCatalogueQuery.Type

export const CatalogueQuestionParams = Schema.Struct({ questionId: WrittenQuestionId })

export const CatalogueRevisionParams = Schema.Struct({
  questionId: WrittenQuestionId,
  revisionId: QuestionRevisionId,
})

export const ContentDocumentsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search,
  id: Schema.optional(ReferenceDocumentId),
})

export type ContentDocumentsQuery = typeof ContentDocumentsQuery.Type

export const CatalogueDocumentParams = Schema.Struct({ documentId: ReferenceDocumentId })

export const CatalogueDocumentFragmentQuery = Schema.Struct({ address: DocumentSectionAddress })

export const ContentPathsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search,
  id: Schema.optional(QualificationPathId),
})

export type ContentPathsQuery = typeof ContentPathsQuery.Type
