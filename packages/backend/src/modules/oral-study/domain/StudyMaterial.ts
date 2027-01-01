import {
  OralQuestionId,
  type OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'

export const CategoryQuestionPool = Schema.Struct({
  id: OralQuestionCategoryId,
  name: Schema.NonEmptyString,
  availableQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
})

export type CategoryQuestionPool = typeof CategoryQuestionPool.Type

export const StudyGroupPool = Schema.Struct({
  id: Schema.OptionFromNullOr(OralSubcategoryId),
  name: Schema.OptionFromNullOr(Schema.NonEmptyString),
  availableQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
})

export type StudyGroupPool = typeof StudyGroupPool.Type

export const CategoryQuestion = Schema.Struct({
  questionId: OralQuestionId,
  body: RichContent,
  isFavorite: Schema.Boolean,
  hasNote: Schema.Boolean,
})

export type CategoryQuestion = typeof CategoryQuestion.Type

export type SessionCandidate = {
  readonly questionId: OralQuestionId
  readonly oralRevisionId: OralRevisionId
}
