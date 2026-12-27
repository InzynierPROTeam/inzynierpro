import {
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const ManagedOralCategories = Schema.Struct({
  categories: Schema.Array(
    Schema.Struct({
      id: OralQuestionCategoryId,
      name: Schema.NonEmptyString,
      description: Schema.NullOr(Schema.NonEmptyString),
      questionCount: QuestionCount,
      paths: Schema.Array(
        Schema.Struct({ pathId: QualificationPathId, position: PathOralCategoryPosition }),
      ),
    }),
  ),
  paths: Schema.Array(Schema.Struct({ id: QualificationPathId, name: Schema.NonEmptyString })),
})

export type ManagedOralCategories = typeof ManagedOralCategories.Type

export const CreatedOralCategory = Schema.Struct({ id: OralQuestionCategoryId })
