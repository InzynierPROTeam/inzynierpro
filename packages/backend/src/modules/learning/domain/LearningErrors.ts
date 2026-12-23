import { Schema } from 'effect'

export class QuestionNotOnPath extends Schema.TaggedError<
  QuestionNotOnPath,
  { readonly brand: unique symbol }
>()('QuestionNotOnPath', {}) {}

export class StaleSessionScope extends Schema.TaggedError<
  StaleSessionScope,
  { readonly brand: unique symbol }
>()('StaleSessionScope', {}) {}

export class SessionQuestionMissing extends Schema.TaggedError<
  SessionQuestionMissing,
  { readonly brand: unique symbol }
>()('SessionQuestionMissing', {}) {}

export class SessionAlreadyEnded extends Schema.TaggedError<
  SessionAlreadyEnded,
  { readonly brand: unique symbol }
>()('SessionAlreadyEnded', {}) {}

export class QuestionRevisionWithdrawn extends Schema.TaggedError<
  QuestionRevisionWithdrawn,
  { readonly brand: unique symbol }
>()('QuestionRevisionWithdrawn', {}) {}

export class StudySessionMissing extends Schema.TaggedError<
  StudySessionMissing,
  { readonly brand: unique symbol }
>()('StudySessionMissing', {}) {}
