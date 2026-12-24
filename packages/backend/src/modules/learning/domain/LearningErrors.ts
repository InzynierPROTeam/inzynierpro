import { Schema } from 'effect'

export class QuestionNotOnPath extends Schema.TaggedError<
  QuestionNotOnPath,
  { readonly brand: unique symbol }
>()('QuestionNotOnPath', {}) {}

export class StaleSessionScope extends Schema.TaggedError<
  StaleSessionScope,
  { readonly brand: unique symbol }
>()('StaleSessionScope', {}) {}

export class SessionQuestionNotFound extends Schema.TaggedError<
  SessionQuestionNotFound,
  { readonly brand: unique symbol }
>()('SessionQuestionNotFound', {}) {}

export class SessionAlreadyEnded extends Schema.TaggedError<
  SessionAlreadyEnded,
  { readonly brand: unique symbol }
>()('SessionAlreadyEnded', {}) {}

export class QuestionRevisionWithdrawn extends Schema.TaggedError<
  QuestionRevisionWithdrawn,
  { readonly brand: unique symbol }
>()('QuestionRevisionWithdrawn', {}) {}
