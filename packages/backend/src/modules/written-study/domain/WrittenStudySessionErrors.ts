import { Schema } from 'effect'

export class AnswerNotInQuestion extends Schema.TaggedError<
  AnswerNotInQuestion,
  { readonly brand: unique symbol }
>()('AnswerNotInQuestion', {}) {}

export class QuestionAlreadyAnswered extends Schema.TaggedError<
  QuestionAlreadyAnswered,
  { readonly brand: unique symbol }
>()('QuestionAlreadyAnswered', {}) {}
