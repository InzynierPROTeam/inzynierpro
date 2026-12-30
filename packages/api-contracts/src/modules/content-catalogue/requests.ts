import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { maximumQuestionSearchLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

export const catalogueSearch = Schema.optional(
  Schema.String.check(Schema.isMaxLength(maximumQuestionSearchLength)),
)

export const ContentDocumentsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: catalogueSearch,
  id: Schema.optional(ReferenceDocumentId),
})

export type ContentDocumentsQuery = typeof ContentDocumentsQuery.Type

export const CatalogueDocumentParams = Schema.Struct({ documentId: ReferenceDocumentId })

export const CatalogueDocumentFragmentQuery = Schema.Struct({ address: DocumentSectionAddress })

export const ContentPathsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: catalogueSearch,
  id: Schema.optional(QualificationPathId),
})

export type ContentPathsQuery = typeof ContentPathsQuery.Type

export const UnitSearchQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: Schema.NonEmptyString.check(Schema.isMaxLength(maximumQuestionSearchLength)),
})
