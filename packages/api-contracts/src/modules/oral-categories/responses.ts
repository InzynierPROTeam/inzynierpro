import { Uuid } from '@inzpro/domain/common/id'
import {
  OralCategoryKind,
  OralSubcategoryId,
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  ReferenceDocumentId,
  QuestionCount,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { ContentPath } from '~api-contracts/modules/content-catalogue/responses.js'

export const ManagedOralCategories = Schema.Struct({
  categories: Schema.Array(
    Schema.Struct({
      id: OralQuestionCategoryId,
      name: Schema.NonEmptyString,
      description: Schema.NullOr(Schema.NonEmptyString),
      kind: OralCategoryKind,
      documentId: Schema.NullOr(ReferenceDocumentId),
      documentTitle: Schema.NullOr(Schema.String),
      children: Schema.Array(
        Schema.Struct({
          id: OralSubcategoryId,
          name: Schema.NonEmptyString,
          questionCount: QuestionCount,
        }),
      ),
      questionCount: QuestionCount,
      paths: Schema.Array(
        Schema.Struct({ pathId: QualificationPathId, position: PathOralCategoryPosition }),
      ),
    }),
  ),
  paths: Schema.Array(ContentPath),
})

export type ManagedOralCategories = typeof ManagedOralCategories.Type

export const CreatedOralCategory = Schema.Struct({ id: OralQuestionCategoryId })

export const CategoryMappings = Schema.Struct({
  categories: Schema.Record(Uuid, OralQuestionCategoryId),
  subcategories: Schema.Record(Uuid, OralSubcategoryId),
})

export type CategoryMappings = typeof CategoryMappings.Type

export const CategoryReview = Schema.Struct({
  roots: Schema.Array(
    Schema.Struct({
      id: Uuid,
      kind: OralCategoryKind,
      name: Schema.String,
      documentId: Schema.NullOr(ReferenceDocumentId),
      documentTitle: Schema.NullOr(Schema.String),
      pathIds: Schema.Array(QualificationPathId),
    }),
  ),
  children: Schema.Array(Schema.Struct({ id: Uuid, categoryId: Uuid, name: Schema.String })),
  mappings: Schema.NullOr(CategoryMappings),
})

export type CategoryReview = typeof CategoryReview.Type
