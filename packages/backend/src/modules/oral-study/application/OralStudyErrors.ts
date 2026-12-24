import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Schema } from 'effect'

export class StudyCategoryNotFound extends Schema.TaggedError<
  StudyCategoryNotFound,
  { readonly brand: unique symbol }
>()('StudyCategoryNotFound', {}) {}

export class UnfinishedSessionExists extends Schema.TaggedError<
  UnfinishedSessionExists,
  { readonly brand: unique symbol }
>()('UnfinishedSessionExists', {
  sessionId: OralStudySessionId,
  currentPosition: SessionQuestionPosition,
}) {}

export class QuizCheckNotFound extends Schema.TaggedError<
  QuizCheckNotFound,
  { readonly brand: unique symbol }
>()('QuizCheckNotFound', {}) {}
