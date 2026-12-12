import { Schema } from 'effect'
import { ConflictAnnotations, errorFields } from '~api-contracts/utils/api-error.js'

export class WorkConflict extends Schema.TaggedError<
  WorkConflict,
  { readonly brand: unique symbol }
>()('WorkConflict', errorFields('work_conflict'), ConflictAnnotations()) {}
