import { Uuid } from '@inzpro/domain/common/id'
import {
  OralQuestionCategoryId,
  OralSubcategoryId,
  OralCategoryKind,
  maxOralCategoryNameLength,
  maxPathsPerOralCategory,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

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
      documentId: Schema.OptionFromNullOr(ReferenceDocumentId),
      documentTitle: Schema.OptionFromNullOr(Schema.String),
      pathIds: Schema.Array(QualificationPathId),
    }),
  ),
  children: Schema.Array(Schema.Struct({ id: Uuid, categoryId: Uuid, name: Schema.String })),
  mappings: Schema.OptionFromNullOr(CategoryMappings),
})

export type CategoryReview = typeof CategoryReview.Type

export const CategoryReviewPayload = Schema.Struct({
  roots: Schema.Array(
    Schema.Struct({
      id: Uuid,
      name: Schema.NonEmptyString.check(
        Schema.isTrimmed(),
        Schema.isMaxLength(maxOralCategoryNameLength),
      ),
      targetId: Schema.OptionFromNullOr(OralQuestionCategoryId),
      documentId: Schema.OptionFromNullOr(ReferenceDocumentId),
      pathIds: Schema.Array(QualificationPathId).check(Schema.isMaxLength(maxPathsPerOralCategory)),
    }),
  ),
  children: Schema.Array(
    Schema.Struct({
      id: Uuid,
      name: Schema.NonEmptyString.check(
        Schema.isTrimmed(),
        Schema.isMaxLength(maxOralCategoryNameLength),
      ),
      targetId: Schema.OptionFromNullOr(OralSubcategoryId),
    }),
  ),
})

export type CategoryReviewPayload = typeof CategoryReviewPayload.Type
