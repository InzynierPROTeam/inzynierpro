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

export const documentOralCategory = 'document'
export const topicOralCategory = 'topic'
export const oralCategoryKinds = [documentOralCategory, topicOralCategory] as const
export const OralCategoryKind = Schema.Literals(oralCategoryKinds)

export type OralCategoryKind = typeof OralCategoryKind.Type

export const OralSubcategoryId = Uuid.pipe(Schema.brand('OralSubcategoryId'))

export type OralSubcategoryId = typeof OralSubcategoryId.Type

export const recommendedSubcategorySize = 5

export const remainingOralQuestions = 'remaining'

export const OralStudyGroup = Schema.Union([
  OralSubcategoryId,
  Schema.Literal(remainingOralQuestions),
])

export type OralStudyGroup = typeof OralStudyGroup.Type
