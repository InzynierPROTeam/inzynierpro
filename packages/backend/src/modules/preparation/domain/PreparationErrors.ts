import { Schema } from 'effect'

export class PathPermissionDenied extends Schema.TaggedError<
  PathPermissionDenied,
  { readonly brand: unique symbol }
>()('PathPermissionDenied', {}) {}

export class StaleExamGoal extends Schema.TaggedError<
  StaleExamGoal,
  { readonly brand: unique symbol }
>()('StaleExamGoal', {}) {}
