import { Schema } from 'effect'

export class QuizNotOffered extends Schema.TaggedError<
  QuizNotOffered,
  { readonly brand: unique symbol }
>()('QuizNotOffered', {}) {}

export class QuizFormatNotSupported extends Schema.TaggedError<
  QuizFormatNotSupported,
  { readonly brand: unique symbol }
>()('QuizFormatNotSupported', {}) {}

export class QuizSelectionNotAllowed extends Schema.TaggedError<
  QuizSelectionNotAllowed,
  { readonly brand: unique symbol }
>()('QuizSelectionNotAllowed', {}) {}

export class QuizCheckAlreadyAnswered extends Schema.TaggedError<
  QuizCheckAlreadyAnswered,
  { readonly brand: unique symbol }
>()('QuizCheckAlreadyAnswered', {}) {}

export class QuizCheckWithdrawn extends Schema.TaggedError<
  QuizCheckWithdrawn,
  { readonly brand: unique symbol }
>()('QuizCheckWithdrawn', {}) {}
