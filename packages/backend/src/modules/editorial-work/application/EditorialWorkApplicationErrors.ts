import { Schema } from 'effect'

export class WorkItemNotFound extends Schema.TaggedError<
  WorkItemNotFound,
  { readonly brand: unique symbol }
>()('WorkItemNotFound', {}) {}

export class GuidelinesVersionNotFound extends Schema.TaggedError<
  GuidelinesVersionNotFound,
  { readonly brand: unique symbol }
>()('GuidelinesVersionNotFound', {}) {}

export class GuidelinesChanged extends Schema.TaggedError<
  GuidelinesChanged,
  { readonly brand: unique symbol }
>()('GuidelinesChanged', {}) {}
