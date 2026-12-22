import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'

export const DocumentQuestionPool = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  availableQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
})

export type DocumentQuestionPool = typeof DocumentQuestionPool.Type

export const SessionDocument = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
})

export type SessionDocument = typeof SessionDocument.Type

export const DocumentQuestion = Schema.Struct({
  questionId: WrittenQuestionId,
  body: Schema.NonEmptyString,
  isFavorite: Schema.Boolean,
  hasNote: Schema.Boolean,
})

export type DocumentQuestion = typeof DocumentQuestion.Type
