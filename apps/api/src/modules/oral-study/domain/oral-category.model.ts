import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'

export const OralCategoryQuestionPool = Schema.Struct({
  id: OralQuestionCategoryId,
  name: Schema.NonEmptyString,
  availableQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
})

export type OralCategoryQuestionPool = typeof OralCategoryQuestionPool.Type

export const OralCategoryQuestion = Schema.Struct({
  questionId: OralQuestionId,
  body: RichContent,
  isFavorite: Schema.Boolean,
  hasNote: Schema.Boolean,
})

export type OralCategoryQuestion = typeof OralCategoryQuestion.Type
