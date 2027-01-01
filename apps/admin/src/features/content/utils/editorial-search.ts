import { EditorialFilters } from '@inzpro/api-contracts/modules/content-proposals/requests'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const EditorialSearch = Schema.Struct({
  ...EditorialFilters.fields,
  documentId: Schema.optionalKey(ReferenceDocumentId),
  categoryId: Schema.optionalKey(OralQuestionCategoryId),
  path: Schema.optionalKey(QualificationPathId),
})
