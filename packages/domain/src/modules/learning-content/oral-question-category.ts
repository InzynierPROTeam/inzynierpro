import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const OralQuestionCategoryId = Uuid.pipe(Schema.brand('OralQuestionCategoryId'))

export type OralQuestionCategoryId = typeof OralQuestionCategoryId.Type

export const maxOralCategoryNameLength = 200
export const maxOralCategoryDescriptionLength = 1000
export const maxPathsPerOralCategory = 200
export const maxOralCategoriesPerPath = 200

export const PathOralCategoryPosition = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('PathOralCategoryPosition'),
)

export type PathOralCategoryPosition = typeof PathOralCategoryPosition.Type
