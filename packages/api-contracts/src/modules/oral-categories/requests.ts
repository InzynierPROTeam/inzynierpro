import { Uuid } from '@inzpro/domain/common/id'
import { OralSubcategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  maxOralCategoriesPerPath,
  maxOralCategoryDescriptionLength,
  maxOralCategoryNameLength,
  maxPathsPerOralCategory,
  OralQuestionCategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const ManagedCategoryParams = Schema.Struct({ categoryId: OralQuestionCategoryId })

export const CategoryPathParams = Schema.Struct({ pathId: QualificationPathId })

export const ManagedCategoryPayload = Schema.Struct({
  name: Schema.NonEmptyString.check(
    Schema.isTrimmed(),
    Schema.isMaxLength(maxOralCategoryNameLength),
  ),
  description: Schema.NullOr(
    Schema.NonEmptyString.check(
      Schema.isTrimmed(),
      Schema.isMaxLength(maxOralCategoryDescriptionLength),
    ),
  ),
})

export const CategoryPathsPayload = Schema.Struct({
  pathIds: Schema.Array(QualificationPathId).check(Schema.isMaxLength(maxPathsPerOralCategory)),
})

export const PathCategoryOrderPayload = Schema.Struct({
  categoryIds: Schema.NonEmptyArray(OralQuestionCategoryId).check(
    Schema.isMaxLength(maxOralCategoriesPerPath),
  ),
})

export const CategoryReviewParams = Schema.Struct({ id: Uuid })

export const CategoryReviewPayload = Schema.Struct({
  roots: Schema.Array(
    Schema.Struct({
      id: Uuid,
      name: Schema.NonEmptyString.check(
        Schema.isTrimmed(),
        Schema.isMaxLength(maxOralCategoryNameLength),
      ),
      targetId: Schema.NullOr(OralQuestionCategoryId),
      documentId: Schema.NullOr(ReferenceDocumentId),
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
      targetId: Schema.NullOr(OralSubcategoryId),
    }),
  ),
})

export type CategoryReviewPayload = typeof CategoryReviewPayload.Type
