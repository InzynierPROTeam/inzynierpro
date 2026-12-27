import { SyllabusRefusal } from '@inzpro/domain/modules/learning-content/syllabus'
import { Schema } from 'effect'

export class SyllabusNotFound extends Schema.TaggedError<
  SyllabusNotFound,
  { readonly brand: unique symbol }
>()('SyllabusNotFound', {}) {}

export class SyllabusConflict extends Schema.TaggedError<
  SyllabusConflict,
  { readonly brand: unique symbol }
>()('SyllabusConflict', {}) {}

export class SyllabusRefused extends Schema.TaggedError<
  SyllabusRefused,
  { readonly brand: unique symbol }
>()('SyllabusRefused', { reason: SyllabusRefusal }) {}
