import {
  maxOralCategoriesPerPath,
  maxOralCategoryDescriptionLength,
  maxOralCategoryNameLength,
  maxPathsPerOralCategory,
  OralQuestionCategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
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
